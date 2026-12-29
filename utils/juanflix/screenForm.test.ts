import { Dimensions } from "react-native";
import { isTabletScreen } from "./screenForm";

const withScreen = (width: number, height: number) =>
  jest
    .spyOn(Dimensions, "get")
    .mockReturnValue({ width, height, scale: 2, fontScale: 1 });

afterEach(() => jest.restoreAllMocks());

it.each([
  [393, 851, false],
  [851, 393, false],
  [800, 1280, true],
  [1280, 800, true],
])("%i x %i → tablet %s", (w, h, expected) => {
  withScreen(w, h);
  expect(isTabletScreen()).toBe(expected);
});
