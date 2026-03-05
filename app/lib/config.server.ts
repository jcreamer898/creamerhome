import { db } from "./db.server";

type Primitive = string | number | boolean | null;
export type ConfigValue = Primitive | Primitive[] | Record<string, Primitive>;

const selectConfigStmt = db.prepare(
  "SELECT value FROM connector_configs WHERE connector = ? AND key = ?",
);
const upsertConfigStmt = db.prepare(`
  INSERT INTO connector_configs (connector, key, value)
  VALUES (?, ?, ?)
  ON CONFLICT(connector, key) DO UPDATE SET
    value = excluded.value,
    updated_at = CURRENT_TIMESTAMP
`);

export const getConfigValue = <T extends ConfigValue>(
  connector: string,
  key: string,
): T | null => {
  const row = selectConfigStmt.get(connector, key) as { value: string } | undefined;
  if (!row) {
    return null;
  }

  return JSON.parse(row.value) as T;
};

export const setConfigValue = (connector: string, key: string, value: ConfigValue): void => {
  upsertConfigStmt.run(connector, key, JSON.stringify(value));
};

export const getConnectorConfigs = (connector: string): Record<string, ConfigValue> => {
  const rows = db
    .prepare("SELECT key, value FROM connector_configs WHERE connector = ?")
    .all(connector) as Array<{ key: string; value: string }>;

  return rows.reduce<Record<string, ConfigValue>>((acc, row) => {
    acc[row.key] = JSON.parse(row.value) as ConfigValue;
    return acc;
  }, {});
};

export const setConnectorToken = (
  connector: string,
  accessToken: string,
  expiresAtUnixSeconds: number,
): void => {
  db.prepare(`
    INSERT INTO oauth_tokens (connector, access_token, expires_at)
    VALUES (?, ?, ?)
    ON CONFLICT(connector) DO UPDATE SET
      access_token = excluded.access_token,
      expires_at = excluded.expires_at,
      updated_at = CURRENT_TIMESTAMP
  `).run(connector, accessToken, expiresAtUnixSeconds);
};

export const getConnectorToken = (
  connector: string,
): { accessToken: string; expiresAtUnixSeconds: number } | null => {
  const row = db
    .prepare("SELECT access_token, expires_at FROM oauth_tokens WHERE connector = ?")
    .get(connector) as { access_token: string; expires_at: number } | undefined;

  if (!row) {
    return null;
  }

  return {
    accessToken: row.access_token,
    expiresAtUnixSeconds: row.expires_at,
  };
};

export type MicrosoftUser = {
  id: string;
  displayName: string;
  email: string;
};

export const upsertMicrosoftUser = (user: MicrosoftUser): void => {
  db.prepare(`
    INSERT INTO microsoft_users (id, display_name, email)
    VALUES (?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      display_name = excluded.display_name,
      email = excluded.email,
      updated_at = CURRENT_TIMESTAMP
  `).run(user.id, user.displayName, user.email);
};

export const getMicrosoftUserById = (id: string): MicrosoftUser | null => {
  const row = db
    .prepare("SELECT id, display_name, email FROM microsoft_users WHERE id = ?")
    .get(id) as { id: string; display_name: string; email: string } | undefined;

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    displayName: row.display_name,
    email: row.email,
  };
};

export const setUserConnectorToken = (
  connector: string,
  userId: string,
  accessToken: string,
  expiresAtUnixSeconds: number,
): void => {
  db.prepare(`
    INSERT INTO oauth_user_tokens (connector, user_id, access_token, expires_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(connector, user_id) DO UPDATE SET
      access_token = excluded.access_token,
      expires_at = excluded.expires_at,
      updated_at = CURRENT_TIMESTAMP
  `).run(connector, userId, accessToken, expiresAtUnixSeconds);
};

export const getUserConnectorToken = (
  connector: string,
  userId: string,
): { accessToken: string; expiresAtUnixSeconds: number } | null => {
  const row = db
    .prepare(
      "SELECT access_token, expires_at FROM oauth_user_tokens WHERE connector = ? AND user_id = ?",
    )
    .get(connector, userId) as { access_token: string; expires_at: number } | undefined;

  if (!row) {
    return null;
  }

  return {
    accessToken: row.access_token,
    expiresAtUnixSeconds: row.expires_at,
  };
};
