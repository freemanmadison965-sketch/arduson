import { Router } from "express";
import { z } from "zod";
import { pool } from "../config/db.js";
import { authenticate, allowRoles } from "../middleware/auth.js";

const router = Router();

router.get("/mine", authenticate, allowRoles("seeker"), async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT a.id, a.status, a.created_at, j.id AS job_id, j.title, j.location, j.country,
              o.name AS organization
       FROM applications a JOIN jobs j ON j.id = a.job_id
       JOIN organizations o ON o.id = j.organization_id
       WHERE a.applicant_id = $1 ORDER BY a.created_at DESC`,
      [req.user.id]
    );
    res.json({ applications: rows });
  } catch (error) {
    next(error);
  }
});

router.post("/:jobId", authenticate, allowRoles("seeker"), async (req, res, next) => {
  const parsed = z.object({
    coverLetter: z.string().trim().max(10000).optional(),
    cvId: z.string().uuid().optional()
  }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  if (!req.user.email_verified) return res.status(403).json({ error: "Verify your email address before applying." });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows: jobs } = await client.query(
      `SELECT id FROM jobs
       WHERE id = $1 AND status = 'published' AND deadline >= CURRENT_DATE`,
      [req.params.jobId]
    );
    if (!jobs[0]) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "This job is no longer accepting applications." });
    }
    let cvUrl = null;
    if (parsed.data.cvId) {
      const { rows: cvs } = await client.query(
        "SELECT file_url FROM cvs WHERE id = $1 AND user_id = $2",
        [parsed.data.cvId, req.user.id]
      );
      if (!cvs[0]) {
        await client.query("ROLLBACK");
        return res.status(400).json({ error: "Choose one of your uploaded CVs." });
      }
      cvUrl = cvs[0].file_url;
    }
    const application = await client.query(
      `INSERT INTO applications (job_id, applicant_id, cover_letter, cv_url)
       VALUES ($1, $2, $3, $4) RETURNING id, status, created_at`,
      [jobs[0].id, req.user.id, parsed.data.coverLetter || "", cvUrl]
    );
    await client.query(
      `INSERT INTO notifications (user_id, title, message)
       SELECT o.owner_id, 'New job application', $2
       FROM jobs j JOIN organizations o ON o.id = j.organization_id
       WHERE j.id = $1`,
      [jobs[0].id, `${req.user.full_name} has applied for a job at your organization.`]
    );
    await client.query("COMMIT");
    res.status(201).json({ application: application.rows[0] });
  } catch (error) {
    await client.query("ROLLBACK");
    if (error.code === "23505") return res.status(409).json({ error: "You have already applied for this job." });
    next(error);
  } finally {
    client.release();
  }
});

router.patch("/:id/withdraw", authenticate, allowRoles("seeker"), async (req, res, next) => {
  try {
    const result = await pool.query(
      `UPDATE applications SET status = 'withdrawn', updated_at = NOW()
       WHERE id = $1 AND applicant_id = $2 AND status IN ('submitted', 'under_review')
       RETURNING id, status`,
      [req.params.id, req.user.id]
    );
    if (!result.rowCount) return res.status(409).json({ error: "This application cannot be withdrawn." });
    res.json({ application: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

router.get("/employer", authenticate, allowRoles("employer"), async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT a.id, a.status, a.cover_letter, a.cv_url, a.created_at,
              u.full_name AS applicant_name, u.email AS applicant_email, j.title, j.id AS job_id
       FROM applications a JOIN jobs j ON j.id = a.job_id
       JOIN organizations o ON o.id = j.organization_id
       JOIN users u ON u.id = a.applicant_id
       WHERE o.owner_id = $1 ORDER BY a.created_at DESC`,
      [req.user.id]
    );
    res.json({ applications: rows });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id/status", authenticate, allowRoles("employer"), async (req, res, next) => {
  const parsed = z.object({ status: z.enum(["under_review", "shortlisted", "interview_scheduled", "accepted", "rejected"]) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Choose a valid application status." });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `UPDATE applications a SET status = $1, updated_at = NOW()
       FROM jobs j JOIN organizations o ON o.id = j.organization_id
       WHERE a.job_id = j.id AND o.owner_id = $2 AND a.id = $3
       RETURNING a.id, a.status, a.applicant_id`,
      [parsed.data.status, req.user.id, req.params.id]
    );
    if (!result.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Application not found." });
    }
    await client.query(
      "INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)",
      [result.rows[0].applicant_id, "Application update", `Your application status changed to ${parsed.data.status.replaceAll("_", " ")}.`]
    );
    await client.query("COMMIT");
    res.json({ application: { id: result.rows[0].id, status: result.rows[0].status } });
  } catch (error) {
    await client.query("ROLLBACK");
    next(error);
  } finally {
    client.release();
  }
});

export default router;
