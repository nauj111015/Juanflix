import { previewDeviceProfile, previewStartTicks } from "./preview";

jest.mock("@/utils/profiles/native", () => ({
  generateDeviceProfile: () => ({
    Name: "native",
    DirectPlayProfiles: [{ Type: "Video" }],
    TranscodingProfiles: [{ Type: "Video", Protocol: "hls" }],
  }),
}));

const MIN = 60 * 10_000_000;

describe("previewStartTicks", () => {
  it("starts a fifth of the way in", () => {
    expect(previewStartTicks(25 * MIN)).toBe(5 * MIN);
  });
  it("never later than ten minutes in", () => {
    expect(previewStartTicks(180 * MIN)).toBe(10 * MIN);
  });
  it("starts at the top without a length", () => {
    expect(previewStartTicks(undefined)).toBe(0);
    expect(previewStartTicks(0)).toBe(0);
  });
});

it("always asks the server for a small transcode", () => {
  const profile = previewDeviceProfile();
  expect(profile.DirectPlayProfiles).toEqual([]);
  expect(profile.MaxStreamingBitrate).toBe(3_000_000);
  expect(profile.TranscodingProfiles).toHaveLength(1);
});
