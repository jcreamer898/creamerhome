export type HueLight = {
  id: string;
  name: string;
  roomName: string;
  on: boolean;
  brightness: number;
};

export type HueScene = {
  id: string;
  name: string;
  roomId: string;
};

export type HueRoom = {
  id: string;
  name: string;
  groupedLightId: string | null;
  on: boolean;
  brightness: number;
  lights: HueLight[];
  scenes: HueScene[];
};

export type HueBridge = {
  id: string;
  internalipaddress: string;
};
