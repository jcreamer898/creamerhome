import { useFetcher } from "react-router";
import type { HueRoom } from "~/connectors/hue/types";

type Props = {
  room: HueRoom;
};

export const HueRoomCard = ({ room }: Props) => {
  const fetcher = useFetcher();
  const hasGroup = Boolean(room.groupedLightId);

  return (
    <section className="rounded-md border border-slate-200 p-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">{room.name}</h3>
        {hasGroup ? (
          <fetcher.Form method="post">
            <input type="hidden" name="intent" value="toggle-room" />
            <input
              type="hidden"
              name="groupedLightId"
              value={room.groupedLightId ?? ""}
            />
            <input
              type="hidden"
              name="nextState"
              value={room.on ? "off" : "on"}
            />
            <button
              type="submit"
              className={`rounded px-3 py-1 text-sm ${
                room.on
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-200 text-slate-800"
              }`}
            >
              {room.on ? "All On" : "All Off"}
            </button>
          </fetcher.Form>
        ) : null}
      </div>

      {hasGroup ? (
        <fetcher.Form method="post" className="mt-3 flex items-center gap-3">
          <input type="hidden" name="intent" value="set-room-brightness" />
          <input
            type="hidden"
            name="groupedLightId"
            value={room.groupedLightId ?? ""}
          />
          <input
            type="range"
            min={1}
            max={100}
            name="brightness"
            defaultValue={room.brightness}
            className="w-full"
            onMouseUp={(event) => {
              event.currentTarget.form?.requestSubmit();
            }}
          />
          <span className="w-10 text-right text-xs text-slate-600">
            {room.brightness}%
          </span>
        </fetcher.Form>
      ) : null}

      {room.scenes.length > 0 ? (
        <div className="mt-3">
          <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">
            Scenes
          </p>
          <div className="flex flex-wrap gap-2">
            {room.scenes.map((scene) => (
              <fetcher.Form key={scene.id} method="post">
                <input type="hidden" name="intent" value="recall-scene" />
                <input type="hidden" name="sceneId" value={scene.id} />
                <button
                  type="submit"
                  className="rounded-full border border-slate-300 px-3 py-1 text-xs text-slate-700 hover:bg-slate-100"
                >
                  {scene.name}
                </button>
              </fetcher.Form>
            ))}
          </div>
        </div>
      ) : null}

      <ul className="mt-3 space-y-3">
        {room.lights.map((light) => (
          <li key={light.id} className="rounded-md border border-slate-200 p-3">
            <div className="flex items-center justify-between">
              <p className="font-medium">{light.name}</p>
              <fetcher.Form method="post">
                <input type="hidden" name="intent" value="toggle-light" />
                <input type="hidden" name="lightId" value={light.id} />
                <input
                  type="hidden"
                  name="nextState"
                  value={light.on ? "off" : "on"}
                />
                <button
                  type="submit"
                  className={`rounded px-3 py-1 text-sm ${
                    light.on
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-200 text-slate-800"
                  }`}
                >
                  {light.on ? "On" : "Off"}
                </button>
              </fetcher.Form>
            </div>

            <fetcher.Form
              method="post"
              className="mt-3 flex items-center gap-3"
            >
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
              <span className="w-10 text-right text-xs text-slate-600">
                {light.brightness}%
              </span>
            </fetcher.Form>
          </li>
        ))}
      </ul>
    </section>
  );
};
