import { redirect } from "react-router";
import type { Route } from "./+types/auth.microsoft.callback";
import { completeMicrosoftAuthCodeSignIn } from "~/connectors/calendar/auth.server";
import { commitAuthSession, getAuthSession } from "~/lib/auth-session.server";

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");
  const session = await getAuthSession(request.headers.get("Cookie"));

  const expectedState = session.get("microsoftAuthState");
  const returnTo = session.get("microsoftAuthReturnTo") || "/";

  session.unset("microsoftAuthState");
  session.unset("microsoftAuthReturnTo");

  if (error) {
    return redirect("/settings/calendar?auth=error", {
      headers: { "Set-Cookie": await commitAuthSession(session) },
    });
  }

  if (!code || !state || state !== expectedState) {
    return redirect("/settings/calendar?auth=invalid-callback", {
      headers: { "Set-Cookie": await commitAuthSession(session) },
    });
  }

  const redirectUri = new URL("/auth/microsoft/callback", request.url).toString();
  const user = await completeMicrosoftAuthCodeSignIn({
    redirectUri,
    code,
  });

  session.set("microsoftUserId", user.id);
  session.set("microsoftDisplayName", user.displayName);
  session.set("microsoftEmail", user.email);

  return redirect(returnTo.startsWith("/") ? returnTo : "/", {
    headers: { "Set-Cookie": await commitAuthSession(session) },
  });
}
