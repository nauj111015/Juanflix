import { fireEvent, render, screen } from "@testing-library/react-native";
import { Linking } from "react-native";
import { ItemActions } from "./SeriesActions";

jest.mock("react-native-webview", () => {
  const { View } = require("react-native");
  return { WebView: (props: object) => <View {...props} /> };
});
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));
jest.mock("@/components/common/HeaderIcon", () => {
  const { Text } = require("react-native");
  return { HeaderIcon: () => <Text>trailer</Text> };
});
jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

describe("ItemActions trailer", () => {
  it("plays a YouTube trailer inside the app", async () => {
    const open = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    await render(
      <ItemActions
        item={{
          RemoteTrailers: [
            { Url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
          ],
        }}
      />,
    );
    expect(screen.queryByTestId("trailer-webview")).toBeNull();
    await fireEvent.press(screen.getByText("trailer"));
    expect(screen.getByTestId("trailer-webview")).toBeTruthy();
    expect(open).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByLabelText("juanflix.trailer_close"));
    expect(screen.queryByTestId("trailer-webview")).toBeNull();
  });

  it("still opens any other trailer link outside", async () => {
    const open = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    await render(
      <ItemActions
        item={{ RemoteTrailers: [{ Url: "https://vimeo.com/12345678" }] }}
      />,
    );
    await fireEvent.press(screen.getByText("trailer"));
    expect(open).toHaveBeenCalledWith("https://vimeo.com/12345678");
  });
});
