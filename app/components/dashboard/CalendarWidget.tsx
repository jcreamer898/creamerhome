import { useEffect } from "react";
import { useRevalidator } from "react-router";
import type { CalendarEvent } from "~/connectors/calendar/types";

type Props = {
  events: CalendarEvent[];
  connected: boolean;
};

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));

export const CalendarWidget = ({ events, connected }: Props) => {
  const revalidator = useRevalidator();

  useEffect(() => {
    const id = setInterval(() => {
      revalidator.revalidate();
    }, 60_000);

    return () => clearInterval(id);
  }, [revalidator]);

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="text-base font-semibold">Outlook Calendar</h2>
      {!connected ? (
        <p className="mt-2 text-sm text-slate-600">
          Connect Microsoft in{" "}
          <a className="underline" href="/settings/calendar">
            Settings → Calendar
          </a>
          .
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {events.length === 0 ? (
            <li className="text-sm text-slate-500">No upcoming events in the next 7 days.</li>
          ) : (
            events.map((event) => (
              <li key={event.id} className="rounded-md border border-slate-200 p-3">
                <p className="font-medium">{event.subject}</p>
                <p className="text-sm text-slate-600">
                  {formatDate(event.start)} - {formatDate(event.end)}
                </p>
                {event.location ? (
                  <p className="text-xs text-slate-500">Location: {event.location}</p>
                ) : null}
              </li>
            ))
          )}
        </ul>
      )}
    </section>
  );
};
