import type { Route } from "./+types/home";
import { CalendarWidget } from "~/components/dashboard/CalendarWidget";
import { HueWidget } from "~/components/dashboard/HueWidget";
import { getUpcomingCalendarEvents } from "~/connectors/calendar/graph.server";
import {
  listHueLights,
  setHueLightBrightness,
  setHueLightPower,
} from "~/connectors/hue/client.server";
import { getConfigValue } from "~/lib/config.server";
import { getAuthenticatedUserFromRequest } from "~/lib/auth-session.server";

export function meta(_: Route.MetaArgs) {
  return [{ title: "CreamerHome Dashboard" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await getAuthenticatedUserFromRequest(request);
  const hasHueConfig = Boolean(
    getConfigValue<string>("hue", "bridgeIp") && getConfigValue<string>("hue", "applicationKey"),
  );

  const [hueLights, calendar] = await Promise.all([
    hasHueConfig ? listHueLights().catch(() => []) : Promise.resolve([]),
    getUpcomingCalendarEvents(user?.id ?? null).catch(() => ({ events: [], connected: false })),
  ]);

  return {
    hueLights,
    hueConfigured: hasHueConfig,
    calendarEvents: calendar.events,
    calendarConnected: calendar.connected,
  };
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "toggle-light") {
    const lightId = String(formData.get("lightId") ?? "");
    const nextState = String(formData.get("nextState") ?? "off");
    await setHueLightPower(lightId, nextState === "on");
    return { ok: true };
  }

  if (intent === "set-brightness") {
    const lightId = String(formData.get("lightId") ?? "");
    const brightness = Number(formData.get("brightness") ?? "0");
    await setHueLightBrightness(lightId, brightness);
    return { ok: true };
  }

  return { ok: false };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <HueWidget initialLights={loaderData.hueLights} configured={loaderData.hueConfigured} />
      <CalendarWidget
        events={loaderData.calendarEvents}
        connected={loaderData.calendarConnected}
      />
    </div>
  );
}
