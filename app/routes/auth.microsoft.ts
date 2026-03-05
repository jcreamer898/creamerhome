import { redirect } from "react-router";
import type { Route } from "./+types/auth.microsoft";
import { getMicrosoftAuthCodeUrl } from "~/connectors/calendar/auth.server";
import { commitAuthSession, getAuthSession } from "~/lib/auth-session.server";

export const loader = () => redirect("/settings/calendar");

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const next = String(formData.get("next") ?? "/");
  const session = await getAuthSession(request.headers.get("Cookie"));
  const redirectUri = new URL("/auth/microsoft/callback", request.url).toString();
  const state = crypto.randomUUID();

  session.set("microsoftAuthState", state);
  session.set("microsoftAuthReturnTo", next.startsWith("/") ? next : "/");

  const authUrl = await getMicrosoftAuthCodeUrl({
    redirectUri,
    state,
  });

  return redirect(authUrl, {
    headers: {
      "Set-Cookie": await commitAuthSession(session),
    },
  });
}
