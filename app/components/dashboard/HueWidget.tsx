import { useEffect, useState } from "react";
import { HueRoomCard } from "./HueRoomCard";
import type { HueRoom } from "~/connectors/hue/types";

type Props = {
  initialRooms: HueRoom[];
  configured: boolean;
};

export const HueWidget = ({ initialRooms, configured }: Props) => {
  const [rooms, setRooms] = useState<HueRoom[]>(initialRooms);

  useEffect(() => {
    setRooms(initialRooms);
  }, [initialRooms]);

  useEffect(() => {
    if (!configured) {
      return;
    }

    const source = new EventSource("/api/hue-events");
    source.addEventListener("rooms", (event) => {
      const next = JSON.parse(event.data) as HueRoom[];
      setRooms(next);
    });
    source.onerror = () => {
      source.close();
    };

    return () => {
      source.close();
    };
  }, [configured]);

  if (!configured) {
    return (
      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-base font-semibold">Philips Hue</h2>
        <p className="mt-2 text-sm text-slate-600">
          Configure Hue first in{" "}
          <a className="underline" href="/settings/hue">
            Settings → Hue
          </a>
          .
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Philips Hue</h2>
        <a className="text-sm text-slate-600 underline" href="/rooms">
          Room view
        </a>
      </div>
      <div className="mt-4 space-y-4">
        {rooms.map((room) => (
          <HueRoomCard key={room.id} room={room} />
        ))}
      </div>
    </section>
  );
};
