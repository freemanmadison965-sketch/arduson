import { Router } from "express";
import { z } from "zod";
import { pool } from "../config/db.js";
import { authenticate, allowRoles } from "../middleware/auth.js";

const router = Router();

router.get("/", async (req, res, next) => {
  const { q = "", country = "", category = "", employmentType = "", page = "1" } = req.query;
  const pageNumber = Math.max(1, Number.parseInt(page, 10) || 1);
  try {
    const { rows } = await pool.query(
      `SELECT j.id, j.title, j.location, j.country, j.employment_type, j.workplace,
              j.salary_min, j.salary_max, j.currency, j.deadline, j.created_at,
              c.name AS category, o.name AS organization, o.logo_url
       FROM jobs j
       JOIN organizations o ON o.id = j.organization_id
       LEFT JOIN job_categories c ON c.id = j.category_id
       WHERE j.status = 'published' AND o.status = 'verified' AND j.deadline >= CURRENT_DATE
         AND ($1 = '' OR j.title ILIKE '%' || $1 || '%' OR o.name ILIKE '%' || $1 || '%')
         AND ($2 = '' OR j.country ILIKE '%' || $2 || '%')
         AND ($3 = '' OR c.name = $3)
         AND ($4 = '' OR j.employment_type = $4)
       ORDER BY j.created_at DESC LIMIT 20 OFFSET $5`,
      [String(q).slice(0, 100), String(country).slice(0, 80), String(category).slice(0, 80),
        String(employmentType).slice(0, 40), (pageNumber - 1) * 20]
    );
    res.json({ jobs: rows, page: pageNumber });
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT j.*, c.name AS category, o.name AS organization, o.description AS organization_description,
              o.logo_url, o.website
       FROM jobs j JOIN organizations o ON o.id = j.organization_id
       LEFT JOIN job_categories c ON c.id = j.category_id
       WHERE j.id = $1 AND j.status = 'published' AND o.status = 'verified'`,
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: "Job not found." });
    res.json({ job: rows[0] });
  } catch (error) {
    next(error);
  }
});

router.post("/", authenticate, allowRoles("employer"), async (req, res, next) => {
  const schema = z.object({
    title: z.string().trim().min(3).max(180),
    description: z.string().trim().min(30),
    responsibilities: z.string().optional(),
    qualifications: z.string().optional(),
    applicationInstructions: z.string().optional(),
    categoryId: z.string().uuid().optional(),
    country: z.string().trim().min(2).max(80),
    location: z.string().trim().min(2).max(120),
    employmentType: z.enum(["full-time", "part-time", "contract", "internship", "temporary", "volunteer", "freelance"]),
    workplace: z.enum(["on-site", "remote", "hybrid"]),
    vacancies: z.number().int().min(1).max(1000).default(1),
    salaryMin: z.number().nonnegative().optional(),
    salaryMax: z.number().nonnegative().optional(),
    currency: z.string().length(3).default("USD"),
    experience: z.string().max(120).optional(),
    education: z.string().max(180).optional(),
    skills: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
    deadline: z.string().date()
  }).refine((data) => !data.salaryMin || !data.salaryMax || data.salaryMin <= data.salaryMax, {
    message: "Minimum salary must not exceed maximum salary."
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  if (!req.user.email_verified) return res.status(403).json({ error: "Verify your email address before posting a job." });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows: organizations } = await client.query(
      "SELECT id, status FROM organizations WHERE owner_id = $1",
      [req.user.id]
    );
    if (!organizations[0]) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Create an organization profile before posting jobs." });
    }
    const data = parsed.data;
    const inserted = await client.query(
      `INSERT INTO jobs
       (organization_id, title, description, responsibilities, qualifications, application_instructions,
        category_id, country, location, employment_type, workplace, vacancies, salary_min, salary_max,
        currency, experience, education, deadline, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,'pending')
       RETURNING id, status`,
      [organizations[0].id, data.title, data.description, data.responsibilities, data.qualifications,
        data.applicationInstructions, data.categoryId || null, data.country, data.location,
        data.employmentType, data.workplace, data.vacancies, data.salaryMin ?? null,
        data.salaryMax ?? null, data.currency.toUpperCase(), data.experience, data.education, data.deadline]
    );
    for (const skill of data.skills) {
      await client.query("INSERT INTO job_skills (job_id, name) VALUES ($1, $2) ON CONFLICT DO NOTHING", [inserted.rows[0].id, skill]);
    }
    await client.query("COMMIT");
    res.status(201).json({ job: inserted.rows[0], message: "Job submitted for administrator approval." });
  } catch (error) {
    await client.query("ROLLBACK");
    next(error);
  } finally {
    client.release();
  }
});

export default router;
