import { createCookieSessionStorage } from "react-router";

export type AuthSessionData = {
  microsoftUserId?: string;
  microsoftDisplayName?: string;
  microsoftEmail?: string;
  microsoftAuthState?: string;
  microsoftAuthReturnTo?: string;
};

const storage = createCookieSessionStorage<AuthSessionData>({
  cookie: {
    name: "__creamerhome_session",
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    secrets: [process.env.SESSION_SECRET ?? "dev-only-change-me"],
    maxAge: 60 * 60 * 24 * 30,
  },
});

export const getAuthSession = (cookieHeader: string | null) => storage.getSession(cookieHeader);
export const commitAuthSession = (session: Awaited<ReturnType<typeof getAuthSession>>) =>
  storage.commitSession(session);
export const destroyAuthSession = (session: Awaited<ReturnType<typeof getAuthSession>>) =>
  storage.destroySession(session);

export const getAuthenticatedUserFromRequest = async (request: Request) => {
  const session = await getAuthSession(request.headers.get("Cookie"));
  const microsoftUserId = session.get("microsoftUserId");
  const microsoftDisplayName = session.get("microsoftDisplayName");
  const microsoftEmail = session.get("microsoftEmail");

  if (!microsoftUserId || !microsoftDisplayName || !microsoftEmail) {
    return null;
  }

  return {
    id: microsoftUserId,
    displayName: microsoftDisplayName,
    email: microsoftEmail,
  };
};
