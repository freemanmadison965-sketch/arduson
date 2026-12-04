import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomBytes, createHash } from "node:crypto";
import { z } from "zod";
import { pool } from "../config/db.js";
import { authenticate } from "../middleware/auth.js";
import { sendEmail } from "../services/email.js";

const router = Router();
const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  password: z.string().min(10).max(72),
  role: z.enum(["seeker", "employer"]),
  organizationName: z.string().trim().min(2).max(180).optional()
});

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function issueJwt(user) {
  return jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "1d" });
}

router.post("/register", async (req, res, next) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  const { fullName, email, password, role, organizationName } = parsed.data;
  if (role === "employer" && !organizationName) {
    return res.status(400).json({ error: "Organization name is required for employer registration." });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const passwordHash = await bcrypt.hash(password, 12);
    const created = await client.query(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES ($1, lower($2), $3, $4) RETURNING id, email, role, full_name`,
      [fullName, email, passwordHash, role]
    );
    const user = created.rows[0];

    if (role === "employer") {
      await client.query(
        "INSERT INTO organizations (owner_id, name) VALUES ($1, $2)",
        [user.id, organizationName]
      );
    }

    const rawToken = randomBytes(32).toString("hex");
    await client.query(
      `INSERT INTO email_verification_tokens (user_id, token_hash, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '24 hours')`,
      [user.id, hashToken(rawToken)]
    );
    await client.query("COMMIT");

    const link = `${process.env.FRONTEND_URL}/verify-email?token=${rawToken}`;
    await sendEmail({
      to: user.email,
      subject: "Verify your JobConnect Africa email",
      text: `Welcome to JobConnect Africa. Verify your email using this link: ${link}`
    });
    res.status(201).json({ message: "Account created. Check your email to verify your address." });
  } catch (error) {
    await client.query("ROLLBACK");
    if (error.code === "23505") return res.status(409).json({ error: "An account with this email already exists." });
    next(error);
  } finally {
    client.release();
  }
});

router.post("/login", async (req, res, next) => {
  const parsed = z.object({ email: z.string().email(), password: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Enter a valid email and password." });
  try {
    const { rows } = await pool.query(
      `SELECT id, email, role, full_name, password_hash, is_active, email_verified
       FROM users WHERE email = lower($1)`,
      [parsed.data.email]
    );
    const user = rows[0];
    if (!user || !user.is_active || !(await bcrypt.compare(parsed.data.password, user.password_hash))) {
      return res.status(401).json({ error: "Email or password is incorrect." });
    }
    delete user.password_hash;
    res.json({ token: issueJwt(user), user });
  } catch (error) {
    next(error);
  }
});

router.post("/verify-email", async (req, res, next) => {
  const token = z.string().min(32).safeParse(req.body?.token);
  if (!token.success) return res.status(400).json({ error: "A valid verification token is required." });
  try {
    const result = await pool.query(
      `UPDATE users SET email_verified = TRUE
       WHERE id = (
         SELECT user_id FROM email_verification_tokens
         WHERE token_hash = $1 AND expires_at > NOW()
       ) RETURNING id`,
      [hashToken(token.data)]
    );
    if (!result.rowCount) return res.status(400).json({ error: "The verification link is invalid or expired." });
    await pool.query("DELETE FROM email_verification_tokens WHERE token_hash = $1", [hashToken(token.data)]);
    res.json({ message: "Email verified. You can now sign in." });
  } catch (error) {
    next(error);
  }
});

router.post("/forgot-password", async (req, res, next) => {
  const email = z.string().email().safeParse(req.body?.email);
  if (!email.success) return res.status(400).json({ error: "Enter a valid email address." });
  try {
    const { rows } = await pool.query("SELECT id, email FROM users WHERE email = lower($1) AND is_active = TRUE", [email.data]);
    if (rows[0]) {
      const rawToken = randomBytes(32).toString("hex");
      await pool.query(
        `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
         VALUES ($1, $2, NOW() + INTERVAL '1 hour')`,
        [rows[0].id, hashToken(rawToken)]
      );
      await sendEmail({
        to: rows[0].email,
        subject: "Reset your JobConnect Africa password",
        text: `Use this link within one hour to reset your password: ${process.env.FRONTEND_URL}/reset-password?token=${rawToken}`
      });
    }
    res.json({ message: "If the account exists, password reset instructions have been sent." });
  } catch (error) {
    next(error);
  }
});

router.post("/reset-password", async (req, res, next) => {
  const parsed = z.object({ token: z.string().min(32), password: z.string().min(10).max(72) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Provide a valid token and a password of at least 10 characters." });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      `SELECT user_id FROM password_reset_tokens
       WHERE token_hash = $1 AND expires_at > NOW() FOR UPDATE`,
      [hashToken(parsed.data.token)]
    );
    if (!rows[0]) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "The password reset link is invalid or expired." });
    }
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    await client.query("UPDATE users SET password_hash = $1 WHERE id = $2", [passwordHash, rows[0].user_id]);
    await client.query("DELETE FROM password_reset_tokens WHERE user_id = $1", [rows[0].user_id]);
    await client.query("COMMIT");
    res.json({ message: "Password updated. Sign in with your new password." });
  } catch (error) {
    await client.query("ROLLBACK");
    next(error);
  } finally {
    client.release();
  }
});

router.get("/me", authenticate, (req, res) => {
  res.json({ user: req.user });
});

export default router;
