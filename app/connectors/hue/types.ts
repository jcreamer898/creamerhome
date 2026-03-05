export type HueLight = {
  id: string;
  name: string;
  roomName: string;
  on: boolean;
  brightness: number;
};

export type HueBridge = {
  id: string;
  internalipaddress: string;
};
