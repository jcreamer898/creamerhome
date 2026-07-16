import type { Route } from "./+types/settings.hue";
import { Form } from "react-router";
import {
  createHueApplicationKey,
  listHueRooms,
} from "~/connectors/hue/client.server";
import { discoverHueBridges } from "~/connectors/hue/discovery.server";
import { getConfigValue, setConfigValue } from "~/lib/config.server";

export async function loader() {
  const bridgeIp = getConfigValue<string>("hue", "bridgeIp") ?? "";
  const applicationKey = getConfigValue<string>("hue", "applicationKey") ?? "";

  let lightCount = 0;
  if (bridgeIp && applicationKey) {
    const rooms = await listHueRooms().catch(() => []);
    lightCount = rooms.reduce((total, room) => total + room.lights.length, 0);
  }

  return { bridgeIp, applicationKey, lightCount };
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = String(formData.get("intent") ?? "");

  if (intent === "save-config") {
    const bridgeIp = String(formData.get("bridgeIp") ?? "").trim();
    const applicationKey = String(formData.get("applicationKey") ?? "").trim();
    if (bridgeIp) {
      setConfigValue("hue", "bridgeIp", bridgeIp);
    }
    if (applicationKey) {
      setConfigValue("hue", "applicationKey", applicationKey);
    }
    return { ok: true, message: "Hue configuration saved." };
  }

  if (intent === "discover") {
    const bridges = await discoverHueBridges();
    if (bridges[0]?.internalipaddress) {
      setConfigValue("hue", "bridgeIp", bridges[0].internalipaddress);
    }
    return { ok: true, message: `Found ${bridges.length} bridge(s).` };
  }

  if (intent === "pair") {
    const bridgeIp = String(formData.get("bridgeIp") ?? "").trim();
    if (!bridgeIp) {
      return { ok: false, message: "Enter bridge IP first." };
    }

    const applicationKey = await createHueApplicationKey(bridgeIp);
    setConfigValue("hue", "bridgeIp", bridgeIp);
    setConfigValue("hue", "applicationKey", applicationKey);
    return { ok: true, message: "Bridge paired and key stored." };
  }

  return { ok: false, message: "Unknown action." };
}

export default function HueSettings({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Philips Hue Settings</h2>
      <p className="text-sm text-slate-600">
        Save your bridge IP and app key, or discover and pair automatically.
      </p>
      {actionData?.message ? (
        <p className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
          {actionData.message}
        </p>
      ) : null}
      <p className="text-sm text-slate-600">
        Detected lights: {loaderData.lightCount}
      </p>

      <Form method="post" className="space-y-3">
        <input type="hidden" name="intent" value="save-config" />
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Bridge IP</span>
          <input
            className="w-full rounded border border-slate-300 px-3 py-2"
            name="bridgeIp"
            defaultValue={loaderData.bridgeIp}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">
            Application Key
          </span>
          <input
            className="w-full rounded border border-slate-300 px-3 py-2 font-mono text-sm"
            name="applicationKey"
            defaultValue={loaderData.applicationKey}
          />
        </label>
        <button
          type="submit"
          className="rounded bg-slate-900 px-4 py-2 text-white"
        >
          Save Configuration
        </button>
      </Form>

      <div className="flex flex-wrap gap-3">
        <Form method="post">
          <input type="hidden" name="intent" value="discover" />
          <button
            type="submit"
            className="rounded bg-slate-200 px-4 py-2 text-slate-900"
          >
            Discover Bridge
          </button>
        </Form>

        <Form method="post" className="flex items-center gap-2">
          <input type="hidden" name="intent" value="pair" />
          <input
            name="bridgeIp"
            defaultValue={loaderData.bridgeIp}
            placeholder="Bridge IP"
            className="rounded border border-slate-300 px-3 py-2"
          />
          <button
            type="submit"
            className="rounded bg-emerald-600 px-4 py-2 text-white"
          >
            Pair (Press Bridge Button)
          </button>
        </Form>
      </div>
    </div>
  );
}
