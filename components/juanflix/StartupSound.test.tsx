import { render } from "@testing-library/react-native";

const mockPlay = jest.fn();
const mockCreate = jest.fn(() => ({
  play: mockPlay,
  remove: jest.fn(),
  volume: 1,
}));
jest.mock("expo-audio", () => ({ createAudioPlayer: () => mockCreate() }));
jest.mock("@/utils/log", () => ({ writeErrorLog: jest.fn() }));
let mockSettings: object | null = null;
jest.mock("@/utils/atoms/settings", () => ({
  useSettings: () => ({ settings: mockSettings }),
}));

import { resetStartupSound, StartupSound } from "./StartupSound";

beforeEach(() => {
  jest.clearAllMocks();
  resetStartupSound();
  jest.useFakeTimers();
});
afterEach(() => jest.useRealTimers());

it("plays once per launch, after the settings load", async () => {
  mockSettings = null;
  const view = await render(<StartupSound />);
  expect(mockPlay).not.toHaveBeenCalled();
  mockSettings = {};
  await view.rerender(<StartupSound />);
  expect(mockPlay).toHaveBeenCalledTimes(1);
  await render(<StartupSound />);
  expect(mockPlay).toHaveBeenCalledTimes(1);
});

it("stays silent when turned off", async () => {
  mockSettings = { startupSound: false };
  await render(<StartupSound />);
  expect(mockCreate).not.toHaveBeenCalled();
});
