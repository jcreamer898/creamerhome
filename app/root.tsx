import {
  Form,
  isRouteErrorResponse,
  Links,
  Meta,
  NavLink,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";

import type { Route } from "./+types/root";
import { getAuthenticatedUserFromRequest } from "~/lib/auth-session.server";
import "./app.css";

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap",
  },
];

export async function loader({ request }: Route.LoaderArgs) {
  const user = await getAuthenticatedUserFromRequest(request);
  return { user };
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App({ loaderData }: Route.ComponentProps) {
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-4">
          <h1 className="text-lg font-semibold">CreamerHome</h1>
          <div className="flex items-center gap-4">
            <nav className="flex items-center gap-3 text-sm">
              <NavLink
                to="/"
                className={({ isActive }) =>
                  `rounded-md px-3 py-1.5 ${isActive ? "bg-slate-900 text-white" : "bg-slate-100"}`
                }
              >
                Dashboard
              </NavLink>
              <NavLink
                to="/rooms"
                className={({ isActive }) =>
                  `rounded-md px-3 py-1.5 ${isActive ? "bg-slate-900 text-white" : "bg-slate-100"}`
                }
              >
                Rooms
              </NavLink>
              <NavLink
                to="/settings/hue"
                className={({ isActive }) =>
                  `rounded-md px-3 py-1.5 ${isActive ? "bg-slate-900 text-white" : "bg-slate-100"}`
                }
              >
                Settings
              </NavLink>
            </nav>

            {loaderData.user ? (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-slate-600">
                  {loaderData.user.displayName}
                </span>
                <Form method="post" action="/auth/logout">
                  <button
                    type="submit"
                    className="rounded bg-slate-200 px-3 py-1.5"
                  >
                    Sign out
                  </button>
                </Form>
              </div>
            ) : (
              <Form method="post" action="/auth/microsoft">
                <input type="hidden" name="next" value="/" />
                <button
                  type="submit"
                  className="rounded bg-emerald-600 px-3 py-1.5 text-sm text-white"
                >
                  Sign in with Microsoft
                </button>
              </Form>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl px-6 py-6">
        <Outlet />
      </main>
    </div>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Oops!";
  let details = "An unexpected error occurred.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "Error";
    details =
      error.status === 404
        ? "The requested page could not be found."
        : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="pt-16 p-4 container mx-auto">
      <h1>{message}</h1>
      <p>{details}</p>
      {stack && (
        <pre className="w-full p-4 overflow-x-auto">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}
