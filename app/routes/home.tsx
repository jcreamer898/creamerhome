import type { Route } from "./+types/home";
import { CalendarWidget } from "~/components/dashboard/CalendarWidget";
import { HueWidget } from "~/components/dashboard/HueWidget";
import { getUpcomingCalendarEvents } from "~/connectors/calendar/graph.server";
import { handleHueFormAction } from "~/connectors/hue/actions.server";
import { listHueRooms } from "~/connectors/hue/client.server";
import { getConfigValue } from "~/lib/config.server";
import { getAuthenticatedUserFromRequest } from "~/lib/auth-session.server";

export function meta(_: Route.MetaArgs) {
  return [{ title: "CreamerHome Dashboard" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await getAuthenticatedUserFromRequest(request);
  const hasHueConfig = Boolean(
    getConfigValue<string>("hue", "bridgeIp") &&
    getConfigValue<string>("hue", "applicationKey"),
  );

  const [hueRooms, calendar] = await Promise.all([
    hasHueConfig ? listHueRooms().catch(() => []) : Promise.resolve([]),
    getUpcomingCalendarEvents(user?.id ?? null).catch(() => ({
      events: [],
      connected: false,
    })),
  ]);

  return {
    hueRooms,
    hueConfigured: hasHueConfig,
    calendarEvents: calendar.events,
    calendarConnected: calendar.connected,
  };
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const handled = await handleHueFormAction(formData);
  return { ok: handled };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <HueWidget
        initialRooms={loaderData.hueRooms}
        configured={loaderData.hueConfigured}
      />
      <CalendarWidget
        events={loaderData.calendarEvents}
        connected={loaderData.calendarConnected}
      />
    </div>
  );
}
