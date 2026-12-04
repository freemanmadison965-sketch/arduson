import { Router } from "express";
import multer from "multer";
import { pool } from "../config/db.js";
import { authenticate } from "../middleware/auth.js";
import { saveUpload } from "../services/storage.js";

const router = Router();
const allowedTypes = new Set(["application/pdf", "image/jpeg", "image/png"]);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!allowedTypes.has(file.mimetype)) return callback(new Error("Only PDF, JPG, and PNG files are allowed."));
    callback(null, true);
  }
});

router.post("/", authenticate, upload.single("file"), async (req, res, next) => {
  if (!req.file) return res.status(400).json({ error: "Choose a file to upload." });
  try {
    if (req.user.role === "admin") return res.status(403).json({ error: "Administrator accounts cannot upload profile documents." });
    const folder = req.user.role === "employer" ? "organization-documents" : "user-documents";
    const stored = await saveUpload(req.file, folder);
    if (req.user.role === "seeker") {
      const { rows } = await pool.query(
        `INSERT INTO cvs (user_id, name, file_url, is_primary)
         VALUES ($1, $2, $3, NOT EXISTS (SELECT 1 FROM cvs WHERE user_id = $1))
         RETURNING id, name, file_url`,
        [req.user.id, req.file.originalname.slice(0, 180), stored.url]
      );
      return res.status(201).json({ file: rows[0] });
    }

    const { rows: organizations } = await pool.query(
      "SELECT id FROM organizations WHERE owner_id = $1",
      [req.user.id]
    );
    if (!organizations[0]) return res.status(400).json({ error: "Create an organization profile before uploading documents." });
    const { rows } = await pool.query(
      `INSERT INTO organization_documents (organization_id, document_url, document_type)
       VALUES ($1, $2, $3) RETURNING id, document_url`,
      [organizations[0].id, stored.url, req.file.mimetype]
    );
    res.status(201).json({ file: rows[0] });
  } catch (error) {
    next(error);
  }
});

router.get("/mine", authenticate, async (req, res, next) => {
  if (req.user.role !== "seeker") return res.status(403).json({ error: "Only job seekers have CV documents." });
  try {
    const { rows } = await pool.query(
      "SELECT id, name, file_url, is_primary, created_at FROM cvs WHERE user_id = $1 ORDER BY created_at DESC",
      [req.user.id]
    );
    res.json({ files: rows });
  } catch (error) {
    next(error);
  }
});

export default router;
