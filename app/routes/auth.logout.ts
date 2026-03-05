import { redirect } from "react-router";
import type { Route } from "./+types/auth.logout";
import { destroyAuthSession, getAuthSession } from "~/lib/auth-session.server";

export const loader = () => redirect("/");

export async function action({ request }: Route.ActionArgs) {
  const session = await getAuthSession(request.headers.get("Cookie"));
  return redirect("/", {
    headers: {
      "Set-Cookie": await destroyAuthSession(session),
    },
  });
}
