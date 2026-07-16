import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("rooms", "routes/rooms.tsx"),
  route("settings", "routes/settings.tsx", [
    route("hue", "routes/settings.hue.tsx"),
    route("calendar", "routes/settings.calendar.tsx"),
  ]),
  route("auth/microsoft", "routes/auth.microsoft.ts"),
  route("auth/microsoft/callback", "routes/auth.microsoft.callback.ts"),
  route("auth/logout", "routes/auth.logout.ts"),
  route("api/hue-events", "routes/api.hue-events.ts"),
] satisfies RouteConfig;
