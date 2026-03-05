import { ConfidentialClientApplication } from "@azure/msal-node";
import {
  getConfigValue,
  setUserConnectorToken,
  upsertMicrosoftUser,
  type MicrosoftUser,
} from "~/lib/config.server";

const SCOPES = ["offline_access", "User.Read", "Calendars.Read"];
const AUTHORITY_BASE = "https://login.microsoftonline.com";

const getEnvValue = (name: string): string | undefined => {
  const fromProcess = process.env[name];
  if (fromProcess) {
    return fromProcess;
  }
  const viteEnv = import.meta.env as Record<string, string | undefined>;
  return viteEnv[name];
};

const getMicrosoftPublicConfig = () => {
  const clientId = getConfigValue<string>("calendar", "clientId") ?? getEnvValue("MICROSOFT_CLIENT_ID");
  if (!clientId) {
    throw new Error("Missing Microsoft client ID. Add it in settings first.");
  }

  const tenantId =
    getConfigValue<string>("calendar", "tenantId") ?? getEnvValue("MICROSOFT_TENANT_ID") ?? "common";

  return { clientId, tenantId };
};

const getMicrosoftConfidentialConfig = () => {
  const { clientId, tenantId } = getMicrosoftPublicConfig();
  const clientSecret = getEnvValue("MICROSOFT_CLIENT_SECRET");
  if (!clientSecret) {
    throw new Error("Missing MICROSOFT_CLIENT_SECRET environment variable.");
  }

  return { clientId, tenantId, clientSecret };
};

const getMsalClient = () => {
  const { clientId, tenantId, clientSecret } = getMicrosoftConfidentialConfig();
  return new ConfidentialClientApplication({
    auth: {
      clientId,
      authority: `${AUTHORITY_BASE}/${tenantId}`,
      clientSecret,
    },
  });
};

const getMicrosoftProfile = async (accessToken: string): Promise<MicrosoftUser> => {
  const response = await fetch(
    "https://graph.microsoft.com/v1.0/me?$select=id,displayName,mail,userPrincipalName",
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );
  if (!response.ok) {
    throw new Error(`Failed to fetch Microsoft profile: ${response.status}`);
  }

  const payload = (await response.json()) as {
    id: string;
    displayName: string;
    mail?: string | null;
    userPrincipalName?: string;
  };

  return {
    id: payload.id,
    displayName: payload.displayName || "Microsoft User",
    email: payload.mail || payload.userPrincipalName || "unknown@example.com",
  };
};

const storeUserTokenFromAuthResult = async (token: {
  accessToken?: string;
  expiresOn?: Date | null;
}): Promise<MicrosoftUser> => {
  if (!token.accessToken || !token.expiresOn) {
    throw new Error("Microsoft authentication failed.");
  }

  const user = await getMicrosoftProfile(token.accessToken);
  upsertMicrosoftUser(user);
  setUserConnectorToken(
    "calendar",
    user.id,
    token.accessToken,
    Math.floor(token.expiresOn.getTime() / 1000),
  );
  return user;
};

export const getMicrosoftAuthCodeUrl = async (options: {
  redirectUri: string;
  state: string;
}): Promise<string> => {
  const client = getMsalClient();
  return client.getAuthCodeUrl({
    scopes: SCOPES,
    redirectUri: options.redirectUri,
    state: options.state,
    prompt: "select_account",
  });
};

export const completeMicrosoftAuthCodeSignIn = async (options: {
  redirectUri: string;
  code: string;
}): Promise<MicrosoftUser> => {
  const client = getMsalClient();
  const token = await client.acquireTokenByCode({
    scopes: SCOPES,
    redirectUri: options.redirectUri,
    code: options.code,
  });
  return storeUserTokenFromAuthResult(token ?? {});
};

export const getMicrosoftConfigDefaults = () => {
  const clientId = getConfigValue<string>("calendar", "clientId") ?? getEnvValue("MICROSOFT_CLIENT_ID") ?? "";
  const tenantId =
    getConfigValue<string>("calendar", "tenantId") ?? getEnvValue("MICROSOFT_TENANT_ID") ?? "common";
  return { clientId, tenantId };
};
