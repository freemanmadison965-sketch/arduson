import "dotenv/config";
import fs from "node:fs/promises";
import { pool } from "../config/db.js";

try {
  const schema = await fs.readFile(new URL("../../../database/schema.sql", import.meta.url), "utf8");
  await pool.query(schema);
  console.info("Database schema and seed data applied.");
} catch (error) {
  console.error("Database setup failed:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
