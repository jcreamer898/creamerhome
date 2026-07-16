import https from "node:https";
import { getConfigValue } from "~/lib/config.server";
import type { HueLight, HueRoom, HueScene } from "./types";

type HueResourceRecord = {
  id: string;
  metadata?: { name?: string };
  owner?: { rid?: string };
  on?: { on?: boolean };
  dimming?: { brightness?: number };
};

type HueRoomRecord = {
  id: string;
  metadata?: { name?: string };
  children?: Array<{ rid?: string }>;
  services?: Array<{ rid?: string; rtype?: string }>;
};

type HueSceneRecord = {
  id: string;
  metadata?: { name?: string };
  group?: { rid?: string; rtype?: string };
};

type HueGroupedLightRecord = {
  id: string;
  on?: { on?: boolean };
  dimming?: { brightness?: number };
};

const hueJsonRequest = async <T>(
  bridgeIp: string,
  applicationKey: string,
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> => {
  const payload = body ? JSON.stringify(body) : undefined;

  return new Promise<T>((resolve, reject) => {
    const request = https.request(
      {
        host: bridgeIp,
        path,
        method,
        rejectUnauthorized: false,
        headers: {
          "hue-application-key": applicationKey,
          "Content-Type": "application/json",
          ...(payload ? { "Content-Length": Buffer.byteLength(payload) } : {}),
        },
      },
      (response) => {
        const chunks: Buffer[] = [];
        response.on("data", (chunk: Buffer) => {
          chunks.push(chunk);
        });
        response.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          try {
            const json = text ? (JSON.parse(text) as T) : ({} as T);
            resolve(json);
          } catch {
            reject(
              new Error(`Hue bridge returned a non-JSON response for ${path}.`),
            );
          }
        });
      },
    );

    request.on("error", (error) => reject(error));
    if (payload) {
      request.write(payload);
    }
    request.end();
  });
};

const getHueCredentials = () => {
  const bridgeIp = getConfigValue<string>("hue", "bridgeIp");
  const applicationKey = getConfigValue<string>("hue", "applicationKey");

  if (!bridgeIp || !applicationKey) {
    throw new Error("Hue bridge is not configured yet.");
  }

  return { bridgeIp, applicationKey };
};

export const createHueApplicationKey = async (
  bridgeIp: string,
): Promise<string> => {
  const response = await new Promise<
    Array<{ success?: { username?: string }; error?: unknown }>
  >((resolve, reject) => {
    const payload = JSON.stringify({
      devicetype: "creamerhome#server",
      generateclientkey: true,
    });

    const request = https.request(
      {
        host: bridgeIp,
        path: "/api",
        method: "POST",
        rejectUnauthorized: false,
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(payload),
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          resolve(
            JSON.parse(text) as Array<{ success?: { username?: string } }>,
          );
        });
      },
    );
    request.on("error", reject);
    request.write(payload);
    request.end();
  });

  const key = response[0]?.success?.username;
  if (!key) {
    throw new Error(
      "Hue pairing failed. Press the bridge button and retry within 30 seconds.",
    );
  }

  return key;
};

const compareByName = <T extends { name: string }>(a: T, b: T): number =>
  a.name.localeCompare(b.name, undefined, { sensitivity: "base" });

const toHueLight = (record: HueResourceRecord, roomName: string): HueLight => ({
  id: record.id,
  name: record.metadata?.name ?? "Unnamed Light",
  roomName,
  on: Boolean(record.on?.on),
  brightness: Math.round(record.dimming?.brightness ?? 0),
});

export const listHueRooms = async (): Promise<HueRoom[]> => {
  const { bridgeIp, applicationKey } = getHueCredentials();
  const [lightPayload, roomPayload, scenePayload, groupPayload] =
    await Promise.all([
      hueJsonRequest<{ data: HueResourceRecord[] }>(
        bridgeIp,
        applicationKey,
        "/clip/v2/resource/light",
      ),
      hueJsonRequest<{ data: HueRoomRecord[] }>(
        bridgeIp,
        applicationKey,
        "/clip/v2/resource/room",
      ),
      hueJsonRequest<{ data: HueSceneRecord[] }>(
        bridgeIp,
        applicationKey,
        "/clip/v2/resource/scene",
      ),
      hueJsonRequest<{ data: HueGroupedLightRecord[] }>(
        bridgeIp,
        applicationKey,
        "/clip/v2/resource/grouped_light",
      ),
    ]);

  const groupedById = new Map(
    groupPayload.data.map((group) => [group.id, group]),
  );

  const rooms: HueRoom[] = roomPayload.data.map((room) => {
    const roomName = room.metadata?.name ?? "Unassigned";
    const groupedLightId =
      room.services?.find((service) => service.rtype === "grouped_light")
        ?.rid ?? null;
    const grouped = groupedLightId
      ? groupedById.get(groupedLightId)
      : undefined;
    const deviceRids = new Set(
      (room.children ?? [])
        .map((child) => child.rid)
        .filter((rid): rid is string => Boolean(rid)),
    );

    const lights = lightPayload.data
      .filter((light) => light.owner?.rid && deviceRids.has(light.owner.rid))
      .map((light) => toHueLight(light, roomName))
      .sort(compareByName);

    const scenes: HueScene[] = scenePayload.data
      .filter((scene) => scene.group?.rid === room.id)
      .map((scene) => ({
        id: scene.id,
        name: scene.metadata?.name ?? "Scene",
        roomId: room.id,
      }))
      .sort(compareByName);

    return {
      id: room.id,
      name: roomName,
      groupedLightId,
      on: Boolean(grouped?.on?.on),
      brightness: Math.round(grouped?.dimming?.brightness ?? 0),
      lights,
      scenes,
    };
  });

  const assignedLightIds = new Set(
    rooms.flatMap((room) => room.lights.map((light) => light.id)),
  );
  const orphanLights = lightPayload.data
    .filter((light) => !assignedLightIds.has(light.id))
    .map((light) => toHueLight(light, "Unassigned"))
    .sort(compareByName);

  if (orphanLights.length > 0) {
    rooms.push({
      id: "unassigned",
      name: "Unassigned",
      groupedLightId: null,
      on: orphanLights.some((light) => light.on),
      brightness: 0,
      lights: orphanLights,
      scenes: [],
    });
  }

  return rooms.sort(compareByName);
};

export const setHueLightPower = async (
  lightId: string,
  on: boolean,
): Promise<void> => {
  const { bridgeIp, applicationKey } = getHueCredentials();
  await hueJsonRequest(
    bridgeIp,
    applicationKey,
    `/clip/v2/resource/light/${lightId}`,
    "PUT",
    { on: { on } },
  );
};

export const setHueLightBrightness = async (
  lightId: string,
  brightness: number,
): Promise<void> => {
  const { bridgeIp, applicationKey } = getHueCredentials();
  const next = Math.max(1, Math.min(100, Math.round(brightness)));
  await hueJsonRequest(
    bridgeIp,
    applicationKey,
    `/clip/v2/resource/light/${lightId}`,
    "PUT",
    { dimming: { brightness: next } },
  );
};

export const setHueGroupPower = async (
  groupedLightId: string,
  on: boolean,
): Promise<void> => {
  const { bridgeIp, applicationKey } = getHueCredentials();
  await hueJsonRequest(
    bridgeIp,
    applicationKey,
    `/clip/v2/resource/grouped_light/${groupedLightId}`,
    "PUT",
    { on: { on } },
  );
};

export const setHueGroupBrightness = async (
  groupedLightId: string,
  brightness: number,
): Promise<void> => {
  const { bridgeIp, applicationKey } = getHueCredentials();
  const next = Math.max(1, Math.min(100, Math.round(brightness)));
  await hueJsonRequest(
    bridgeIp,
    applicationKey,
    `/clip/v2/resource/grouped_light/${groupedLightId}`,
    "PUT",
    { dimming: { brightness: next } },
  );
};

export const recallHueScene = async (sceneId: string): Promise<void> => {
  const { bridgeIp, applicationKey } = getHueCredentials();
  await hueJsonRequest(
    bridgeIp,
    applicationKey,
    `/clip/v2/resource/scene/${sceneId}`,
    "PUT",
    { recall: { action: "active" } },
  );
};
