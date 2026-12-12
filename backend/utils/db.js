import "dotenv/config";
import pg from "pg";

if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL to the PostgreSQL connection string.");
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
pool.on("error", error => console.error("Idle PostgreSQL connection failed", error.message));
