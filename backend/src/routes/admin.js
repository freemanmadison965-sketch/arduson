import { Router } from "express";
import { z } from "zod";
import { pool } from "../config/db.js";
import { authenticate, allowRoles } from "../middleware/auth.js";

const router = Router();
router.use(authenticate, allowRoles("admin"));

router.get("/stats", async (_req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM users) AS users,
        (SELECT COUNT(*) FROM users WHERE role = 'seeker') AS seekers,
        (SELECT COUNT(*) FROM organizations) AS organizations,
        (SELECT COUNT(*) FROM organizations WHERE status = 'verified') AS verified_organizations,
        (SELECT COUNT(*) FROM jobs) AS jobs,
        (SELECT COUNT(*) FROM jobs WHERE status = 'pending') AS pending_jobs,
        (SELECT COUNT(*) FROM applications) AS applications
    `);
    res.json({ stats: rows[0] });
  } catch (error) {
    next(error);
  }
});

router.get("/organizations", async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT o.id, o.name, o.status, o.created_at, u.email AS owner_email,
              COALESCE(json_agg(json_build_object('id', d.id, 'url', d.document_url, 'type', d.document_type))
                FILTER (WHERE d.id IS NOT NULL), '[]'::json) AS documents
       FROM organizations o JOIN users u ON u.id = o.owner_id
       LEFT JOIN organization_documents d ON d.organization_id = o.id
       GROUP BY o.id, u.email
       ORDER BY o.created_at DESC`
    );
    res.json({ organizations: rows });
  } catch (error) {
    next(error);
  }
});

router.patch("/organizations/:id", async (req, res, next) => {
  const parsed = z.object({ status: z.enum(["verified", "rejected"]) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Choose verified or rejected." });
  try {
    const result = await pool.query(
      `UPDATE organizations SET status = $1, updated_at = NOW()
       WHERE id = $2 RETURNING id, name, status`,
      [parsed.data.status, req.params.id]
    );
    if (!result.rowCount) return res.status(404).json({ error: "Organization not found." });
    res.json({ organization: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

router.get("/jobs", async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT j.id, j.title, j.status, j.created_at, o.name AS organization
       FROM jobs j JOIN organizations o ON o.id = j.organization_id
       WHERE j.status = 'pending' ORDER BY j.created_at`
    );
    res.json({ jobs: rows });
  } catch (error) {
    next(error);
  }
});

router.patch("/jobs/:id", async (req, res, next) => {
  const parsed = z.object({ status: z.enum(["published", "rejected"]) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Choose published or rejected." });
  try {
    const result = await pool.query(
      `UPDATE jobs SET status = $1, updated_at = NOW()
       WHERE id = $2 AND status = 'pending' RETURNING id, title, status`,
      [parsed.data.status, req.params.id]
    );
    if (!result.rowCount) return res.status(404).json({ error: "Pending job not found." });
    res.json({ job: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

export default router;
