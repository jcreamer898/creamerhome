import { getUserConnectorToken } from "~/lib/config.server";
import type { CalendarEvent } from "./types";

type GraphListEventsResponse = {
  value: Array<{
    id: string;
    subject: string;
    start: { dateTime: string };
    end: { dateTime: string };
    location?: { displayName?: string };
  }>;
};

export const getUpcomingCalendarEvents = async (
  microsoftUserId: string | null,
  limit = 8,
): Promise<{ events: CalendarEvent[]; connected: boolean }> => {
  if (!microsoftUserId) {
    return { events: [], connected: false };
  }

  const token = getUserConnectorToken("calendar", microsoftUserId);
  if (!token) {
    return { events: [], connected: false };
  }

  const now = Math.floor(Date.now() / 1000);
  if (token.expiresAtUnixSeconds <= now) {
    return { events: [], connected: false };
  }

  const startIso = new Date().toISOString();
  const endIso = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  const query = new URLSearchParams({
    startDateTime: startIso,
    endDateTime: endIso,
    $top: String(limit),
    $orderby: "start/dateTime",
  });

  const response = await fetch(
    `https://graph.microsoft.com/v1.0/me/calendarView?${query.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${token.accessToken}`,
      },
    },
  );

  if (!response.ok) {
    throw new Error(`Graph API failed: ${response.status}`);
  }

  const payload = (await response.json()) as GraphListEventsResponse;
  return {
    connected: true,
    events: payload.value.map((event) => ({
      id: event.id,
      subject: event.subject || "(No title)",
      start: event.start.dateTime,
      end: event.end.dateTime,
      location: event.location?.displayName,
    })),
  };
};
