import { creditsStartMs } from "./creditsStart";

const ticks = (ms: number) => ms * 10_000;

describe("creditsStartMs", () => {
  test("an outro segment wins", () => {
    expect(
      creditsStartMs(
        [1_300_000],
        [{ Name: "Credits", StartPositionTicks: ticks(1_320_000) }],
        1_382_000,
      ),
    ).toBe(1_300_000);
  });

  test("a late credits chapter stands in", () => {
    expect(
      creditsStartMs(
        [],
        [
          { Name: "Intro", StartPositionTicks: 0 },
          { Name: "Credits", StartPositionTicks: ticks(1_322_000) },
        ],
        1_382_000,
      ),
    ).toBe(1_322_000);
  });

  test("an early chapter named like credits is ignored", () => {
    expect(
      creditsStartMs(
        [],
        [{ Name: "Opening credits", StartPositionTicks: ticks(30_000) }],
        1_382_000,
      ),
    ).toBeUndefined();
  });
});
