import { render } from "@testing-library/react-native";
import type { TestInstance } from "test-renderer";
import { TV_DETAIL_OVERVIEW_MAX_WIDTH_RATIO } from "@/constants/TVDetailLayout";
import { ItemContentSkeletonTV } from "./ItemContentSkeleton.tv";

let mockWindowWidth = 1920;

jest.mock("react-native/Libraries/Utilities/useWindowDimensions", () => ({
  __esModule: true,
  default: () => ({
    width: mockWindowWidth,
    height: 1080,
    scale: 1,
    fontScale: 1,
  }),
}));

const overviewMaxWidth = (root: TestInstance | null) => {
  const [overview] = root!.queryAll(
    (node) => node.props?.style?.maxWidth !== undefined,
  );
  return overview.props.style.maxWidth;
};

describe("ItemContentSkeletonTV", () => {
  test("resizes the placeholders when the window width changes", async () => {
    const { root, rerender } = await render(<ItemContentSkeletonTV />);

    expect(overviewMaxWidth(root)).toBe(
      1920 * TV_DETAIL_OVERVIEW_MAX_WIDTH_RATIO,
    );

    mockWindowWidth = 1280;
    await rerender(<ItemContentSkeletonTV />);

    expect(overviewMaxWidth(root)).toBe(
      1280 * TV_DETAIL_OVERVIEW_MAX_WIDTH_RATIO,
    );
  });

  test("draws no poster placeholder, as the loaded page has none", async () => {
    const { root } = await render(<ItemContentSkeletonTV />);
    const posters = root!.queryAll(
      (node) => node.props?.style?.aspectRatio === 2 / 3,
    );
    expect(posters).toHaveLength(0);
  });
});
