import { SQLiteDatabase, openDatabaseAsync } from "expo-sqlite";
import { runMigrations } from "./migrations";

const DATABASE_NAME = "unilog.db";

let databasePromise: Promise<SQLiteDatabase> | null = null;

export async function getDatabase(): Promise<SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = (async () => {
      console.log("[SQLite] 1. Opening database...");

      const database = await openDatabaseAsync(DATABASE_NAME);

      console.log("[SQLite] 2. Database opened.");

      console.log("[SQLite] 3. Enabling WAL...");
      await database.execAsync("PRAGMA journal_mode = WAL;");
      console.log("[SQLite] 4. WAL enabled.");

      console.log("[SQLite] 5. Enabling foreign keys...");
      await database.execAsync("PRAGMA foreign_keys = ON;");
      console.log("[SQLite] 6. Foreign keys enabled.");

      console.log("[SQLite] 7. Running migrations...");
      await runMigrations(database);
      console.log("[SQLite] 8. Migrations completed.");

      return database;
    })().catch((error) => {
      console.error("[SQLite] Initialization failed:", error);
      databasePromise = null;
      throw error;
    });
  }

  return databasePromise;
}
