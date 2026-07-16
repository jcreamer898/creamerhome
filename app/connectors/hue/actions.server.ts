import {
  recallHueScene,
  setHueGroupBrightness,
  setHueGroupPower,
  setHueLightBrightness,
  setHueLightPower,
} from "./client.server";

export const handleHueFormAction = async (
  formData: FormData,
): Promise<boolean> => {
  const intent = String(formData.get("intent") ?? "");

  if (intent === "toggle-light") {
    const lightId = String(formData.get("lightId") ?? "");
    const nextState = String(formData.get("nextState") ?? "off");
    await setHueLightPower(lightId, nextState === "on");
    return true;
  }

  if (intent === "set-brightness") {
    const lightId = String(formData.get("lightId") ?? "");
    const brightness = Number(formData.get("brightness") ?? "0");
    await setHueLightBrightness(lightId, brightness);
    return true;
  }

  if (intent === "toggle-room") {
    const groupedLightId = String(formData.get("groupedLightId") ?? "");
    const nextState = String(formData.get("nextState") ?? "off");
    if (groupedLightId) {
      await setHueGroupPower(groupedLightId, nextState === "on");
    }
    return true;
  }

  if (intent === "set-room-brightness") {
    const groupedLightId = String(formData.get("groupedLightId") ?? "");
    const brightness = Number(formData.get("brightness") ?? "0");
    if (groupedLightId) {
      await setHueGroupBrightness(groupedLightId, brightness);
    }
    return true;
  }

  if (intent === "recall-scene") {
    const sceneId = String(formData.get("sceneId") ?? "");
    if (sceneId) {
      await recallHueScene(sceneId);
    }
    return true;
  }

  return false;
};
