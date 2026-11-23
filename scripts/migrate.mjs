// Applies Drizzle migrations with production dependencies only (no
// drizzle-kit), so the container can migrate on startup.
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

if (!process.env.DATABASE_URL) {
	console.error("DATABASE_URL is not set");
	process.exit(1);
}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
	await migrate(drizzle(pool), { migrationsFolder: "./drizzle" });
	console.log("Database migrations applied");
} finally {
	await pool.end();
}
