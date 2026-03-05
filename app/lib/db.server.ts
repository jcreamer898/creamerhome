import "dotenv/config";
import Database from "better-sqlite3";
import path from "node:path";

const dbPath = process.env.HOMEHUB_DB_PATH ?? path.join(process.cwd(), "homehub.db");
const db = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS connector_configs (
    connector TEXT NOT NULL,
    key TEXT NOT NULL,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (connector, key)
  );

  CREATE TABLE IF NOT EXISTS oauth_tokens (
    connector TEXT NOT NULL,
    access_token TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (connector)
  );

  CREATE TABLE IF NOT EXISTS microsoft_users (
    id TEXT NOT NULL PRIMARY KEY,
    display_name TEXT NOT NULL,
    email TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS oauth_user_tokens (
    connector TEXT NOT NULL,
    user_id TEXT NOT NULL,
    access_token TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (connector, user_id)
  );
`);

export { db };
