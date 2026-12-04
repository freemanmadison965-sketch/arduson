import "dotenv/config";
import bcrypt from "bcryptjs";
import { pool } from "../config/db.js";

const [email, fullName, password] = process.argv.slice(2);
if (!email || !fullName || !password || password.length < 14) {
  console.error("Usage: npm run admin:create -- <email> <full-name> <password-at-least-14-characters>");
  process.exitCode = 1;
} else {
  try {
    const hash = await bcrypt.hash(password, 12);
    await pool.query(
      `INSERT INTO users (email, full_name, password_hash, role, email_verified)
       VALUES (lower($1), $2, $3, 'admin', TRUE)`,
      [email, fullName, hash]
    );
    console.info(`Administrator account created for ${email}.`);
  } catch (error) {
    console.error("Administrator creation failed:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
