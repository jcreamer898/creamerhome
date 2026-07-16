import { useEffect, useState } from "react";
import type { Route } from "./+types/rooms";
import { HueRoomCard } from "~/components/dashboard/HueRoomCard";
import { handleHueFormAction } from "~/connectors/hue/actions.server";
import { listHueRooms } from "~/connectors/hue/client.server";
import type { HueRoom } from "~/connectors/hue/types";
import { getConfigValue } from "~/lib/config.server";

export function meta(_: Route.MetaArgs) {
  return [{ title: "Rooms · CreamerHome" }];
}

export async function loader(_: Route.LoaderArgs) {
  const hasHueConfig = Boolean(
    getConfigValue<string>("hue", "bridgeIp") &&
    getConfigValue<string>("hue", "applicationKey"),
  );

  const rooms = hasHueConfig ? await listHueRooms().catch(() => []) : [];

  return { rooms, configured: hasHueConfig };
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const handled = await handleHueFormAction(formData);
  return { ok: handled };
}

export default function Rooms({ loaderData }: Route.ComponentProps) {
  const [rooms, setRooms] = useState<HueRoom[]>(loaderData.rooms);

  useEffect(() => {
    setRooms(loaderData.rooms);
  }, [loaderData.rooms]);

  useEffect(() => {
    if (!loaderData.configured) {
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
  }, [loaderData.configured]);

  if (!loaderData.configured) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <h1 className="text-lg font-semibold">Rooms</h1>
        <p className="mt-2 text-sm text-slate-600">
          Configure Hue first in{" "}
          <a className="underline" href="/settings/hue">
            Settings → Hue
          </a>
          .
        </p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold">Rooms</h1>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rooms.map((room) => (
          <HueRoomCard key={room.id} room={room} />
        ))}
      </div>
    </div>
  );
}
