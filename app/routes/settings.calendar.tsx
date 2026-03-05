import type { Route } from "./+types/settings.calendar";
import { Form } from "react-router";
import { getAuthenticatedUserFromRequest } from "~/lib/auth-session.server";
import { getConfigValue, getUserConnectorToken, setConfigValue } from "~/lib/config.server";

const getEnvValue = (name: string): string | undefined => {
  const fromProcess = process.env[name];
  if (fromProcess) {
    return fromProcess;
  }

  const viteEnv = import.meta.env as Record<string, string | undefined>;
  return viteEnv[name];
};

export async function loader({ request }: Route.LoaderArgs) {
  const user = await getAuthenticatedUserFromRequest(request);
  const clientId = getConfigValue<string>("calendar", "clientId") ?? getEnvValue("MICROSOFT_CLIENT_ID") ?? "";
  const tenantId =
    getConfigValue<string>("calendar", "tenantId") ?? getEnvValue("MICROSOFT_TENANT_ID") ?? "common";
  const token = user ? getUserConnectorToken("calendar", user.id) : null;

  return {
    user,
    clientId,
    tenantId,
    connected: Boolean(token && token.expiresAtUnixSeconds > Math.floor(Date.now() / 1000)),
    expiresAt: token ? new Date(token.expiresAtUnixSeconds * 1000).toISOString() : null,
  };
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = String(formData.get("intent") ?? "");

  if (intent === "save-config") {
    const clientId = String(formData.get("clientId") ?? "").trim();
    const tenantId = String(formData.get("tenantId") ?? "common").trim() || "common";
    if (!clientId) {
      return { ok: false, message: "Client ID is required." };
    }
    setConfigValue("calendar", "clientId", clientId);
    setConfigValue("calendar", "tenantId", tenantId);
    return { ok: true, message: "Microsoft config saved." };
  }

  return { ok: false, message: "Unknown action." };
}

export default function CalendarSettings({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Outlook Calendar Settings</h2>
      <p className="text-sm text-slate-600">
        Use Microsoft Graph with browser sign-in and callback auth code flow.
      </p>
      {actionData?.message ? (
        <p className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
          {actionData.message}
        </p>
      ) : null}

      <p className="text-sm text-slate-600">
        Signed in user: {loaderData.user ? `${loaderData.user.displayName} (${loaderData.user.email})` : "None"}
      </p>
      <p className="text-sm text-slate-600">
        Status: {loaderData.connected ? "Connected" : "Not connected"}
      </p>
      {loaderData.expiresAt ? (
        <p className="text-xs text-slate-500">Token expires: {loaderData.expiresAt}</p>
      ) : null}

      <Form method="post" className="space-y-3">
        <input type="hidden" name="intent" value="save-config" />
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Microsoft Client ID</span>
          <input
            className="w-full rounded border border-slate-300 px-3 py-2 font-mono text-sm"
            name="clientId"
            defaultValue={loaderData.clientId}
            placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Tenant ID</span>
          <input
            className="w-full rounded border border-slate-300 px-3 py-2 font-mono text-sm"
            name="tenantId"
            defaultValue={loaderData.tenantId}
            placeholder="common"
          />
        </label>
        <button type="submit" className="rounded bg-slate-900 px-4 py-2 text-white">
          Save Microsoft Config
        </button>
      </Form>

      <Form method="post" action="/auth/microsoft">
        <input type="hidden" name="next" value="/settings/calendar" />
        <button type="submit" className="rounded bg-emerald-600 px-4 py-2 text-white">
          Sign in with Microsoft
        </button>
      </Form>
    </div>
  );
}
