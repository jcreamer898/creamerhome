import type { HueBridge } from "./types";

export const discoverHueBridges = async (): Promise<HueBridge[]> => {
  const response = await fetch("https://discovery.meethue.com/");
  if (!response.ok) {
    throw new Error(`Hue discovery failed: ${response.status}`);
  }

  return (await response.json()) as HueBridge[];
};
