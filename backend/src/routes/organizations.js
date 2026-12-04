import { Router } from "express";
import { z } from "zod";
import { pool } from "../config/db.js";
import { authenticate, allowRoles } from "../middleware/auth.js";

const router = Router();

router.get("/", async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, name, description, country, city, website, logo_url
       FROM organizations WHERE status = 'verified' ORDER BY name`
    );
    res.json({ organizations: rows });
  } catch (error) {
    next(error);
  }
});

router.get("/me", authenticate, allowRoles("employer"), async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT o.id, o.name, o.description, o.email, o.phone, o.website, o.country, o.city,
              o.logo_url, o.status,
              COALESCE(json_agg(json_build_object('id', d.id, 'url', d.document_url, 'type', d.document_type))
                FILTER (WHERE d.id IS NOT NULL), '[]'::json) AS documents
       FROM organizations o
       LEFT JOIN organization_documents d ON d.organization_id = o.id
       WHERE o.owner_id = $1 GROUP BY o.id`,
      [req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: "Organization profile not found." });
    res.json({ organization: rows[0] });
  } catch (error) {
    next(error);
  }
});

router.put("/me", authenticate, allowRoles("employer"), async (req, res, next) => {
  const parsed = z.object({
    name: z.string().trim().min(2).max(180),
    description: z.string().trim().max(5000).optional(),
    email: z.string().email().max(254).optional().or(z.literal("")),
    phone: z.string().max(40).optional(),
    website: z.string().url().max(500).optional().or(z.literal("")),
    country: z.string().max(80).optional(),
    city: z.string().max(120).optional()
  }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  try {
    const data = parsed.data;
    const { rows } = await pool.query(
      `UPDATE organizations SET name = $1, description = $2, email = $3, phone = $4,
       website = $5, country = $6, city = $7, updated_at = NOW()
       WHERE owner_id = $8 RETURNING id, name, description, email, phone, website, country, city, status`,
      [data.name, data.description || null, data.email || null, data.phone || null,
        data.website || null, data.country || null, data.city || null, req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: "Organization profile not found." });
    res.json({ organization: rows[0] });
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, name, description, country, city, website, logo_url
       FROM organizations WHERE id = $1 AND status = 'verified'`,
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: "Organization not found." });
    res.json({ organization: rows[0] });
  } catch (error) {
    next(error);
  }
});

export default router;
