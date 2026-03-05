import https from "node:https";
import { getConfigValue } from "~/lib/config.server";
import type { HueLight } from "./types";

type HueResourceRecord = {
  id: string;
  metadata?: { name?: string };
  owner?: { rid?: string };
  on?: { on?: boolean };
  dimming?: { brightness?: number };
};

type HueRoomRecord = {
  metadata?: { name?: string };
  children?: Array<{ rid?: string }>;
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
          const json = text ? (JSON.parse(text) as T) : ({} as T);
          resolve(json);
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

export const createHueApplicationKey = async (bridgeIp: string): Promise<string> => {
  const response = await new Promise<Array<{ success?: { username?: string }; error?: unknown }>>(
    (resolve, reject) => {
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
            resolve(JSON.parse(text) as Array<{ success?: { username?: string } }>);
          });
        },
      );
      request.on("error", reject);
      request.write(payload);
      request.end();
    },
  );

  const key = response[0]?.success?.username;
  if (!key) {
    throw new Error("Hue pairing failed. Press the bridge button and retry within 30 seconds.");
  }

  return key;
};

export const listHueLights = async (): Promise<HueLight[]> => {
  const { bridgeIp, applicationKey } = getHueCredentials();
  const [lightPayload, roomPayload] = await Promise.all([
    hueJsonRequest<{ data: HueResourceRecord[] }>(bridgeIp, applicationKey, "/clip/v2/resource/light"),
    hueJsonRequest<{ data: HueRoomRecord[] }>(bridgeIp, applicationKey, "/clip/v2/resource/room"),
  ]);

  const deviceToRoom = new Map<string, string>();
  roomPayload.data.forEach((room) => {
    const roomName = room.metadata?.name ?? "Unassigned";
    room.children?.forEach((child) => {
      if (child.rid) {
        deviceToRoom.set(child.rid, roomName);
      }
    });
  });

  return lightPayload.data
    .map((light) => ({
      id: light.id,
      name: light.metadata?.name ?? "Unnamed Light",
      roomName: light.owner?.rid ? (deviceToRoom.get(light.owner.rid) ?? "Unassigned") : "Unassigned",
      on: Boolean(light.on?.on),
      brightness: Math.round(light.dimming?.brightness ?? 0),
    }))
    .sort(
      (a, b) =>
        a.roomName.localeCompare(b.roomName, undefined, { sensitivity: "base" }) ||
        a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
    );
};

export const setHueLightPower = async (lightId: string, on: boolean): Promise<void> => {
  const { bridgeIp, applicationKey } = getHueCredentials();
  await hueJsonRequest(
    bridgeIp,
    applicationKey,
    `/clip/v2/resource/light/${lightId}`,
    "PUT",
    { on: { on } },
  );
};

export const setHueLightBrightness = async (lightId: string, brightness: number): Promise<void> => {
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
