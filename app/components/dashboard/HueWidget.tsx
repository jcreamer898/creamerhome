import { useEffect, useMemo, useState } from "react";
import { useFetcher } from "react-router";
import type { HueLight } from "~/connectors/hue/types";

type Props = {
  initialLights: HueLight[];
  configured: boolean;
};

export const HueWidget = ({ initialLights, configured }: Props) => {
  const fetcher = useFetcher();
  const [lights, setLights] = useState<HueLight[]>(initialLights);
  const groupedLights = useMemo(() => {
    const byRoom = new Map<string, HueLight[]>();
    lights.forEach((light) => {
      const room = light.roomName || "Unassigned";
      const roomLights = byRoom.get(room) ?? [];
      roomLights.push(light);
      byRoom.set(room, roomLights);
    });

    return [...byRoom.entries()]
      .map(([roomName, roomLights]) => ({
        roomName,
        lights: [...roomLights].sort((a, b) =>
          a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
        ),
      }))
      .sort((a, b) => a.roomName.localeCompare(b.roomName, undefined, { sensitivity: "base" }));
  }, [lights]);

  useEffect(() => {
    setLights(initialLights);
  }, [initialLights]);

  useEffect(() => {
    if (!configured) {
      return;
    }

    const source = new EventSource("/api/hue-events");
    source.addEventListener("lights", (event) => {
      const next = JSON.parse(event.data) as HueLight[];
      setLights(next);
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
          Configure Hue first in <a className="underline" href="/settings/hue">Settings → Hue</a>.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="text-base font-semibold">Philips Hue</h2>
      <div className="mt-4 space-y-4">
        {groupedLights.map((group) => (
          <section key={group.roomName} className="rounded-md border border-slate-200 p-3">
            <h3 className="mb-2 text-sm font-semibold text-slate-700">{group.roomName}</h3>
            <ul className="space-y-3">
              {group.lights.map((light) => (
                <li key={light.id} className="rounded-md border border-slate-200 p-3">
                  <div className="flex items-center justify-between">
                    <p className="font-medium">{light.name}</p>
                    <fetcher.Form method="post">
                      <input type="hidden" name="intent" value="toggle-light" />
                      <input type="hidden" name="lightId" value={light.id} />
                      <input type="hidden" name="nextState" value={light.on ? "off" : "on"} />
                      <button
                        type="submit"
                        className={`rounded px-3 py-1 text-sm ${
                          light.on ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-800"
                        }`}
                      >
                        {light.on ? "On" : "Off"}
                      </button>
                    </fetcher.Form>
                  </div>

                  <fetcher.Form method="post" className="mt-3 flex items-center gap-3">
                    <input type="hidden" name="intent" value="set-brightness" />
                    <input type="hidden" name="lightId" value={light.id} />
                    <input
                      type="range"
                      min={1}
                      max={100}
                      name="brightness"
                      defaultValue={light.brightness}
                      className="w-full"
                      onMouseUp={(event) => {
                        event.currentTarget.form?.requestSubmit();
                      }}
                    />
                    <span className="w-10 text-right text-xs text-slate-600">{light.brightness}%</span>
                  </fetcher.Form>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
};
