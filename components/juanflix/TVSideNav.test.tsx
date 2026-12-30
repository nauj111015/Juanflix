import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { TVSideNav } from "./TVSideNav";

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

const tabs = [
  { key: "(home)", label: "Inicio" },
  { key: "(search)", label: "Buscar" },
  { key: "(libraries)", label: "Biblioteca" },
];

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it("lists search first and changes tab on press", async () => {
  const onTabChange = jest.fn();
  await render(
    <TVSideNav tabs={tabs} activeTabKey='(home)' onTabChange={onTabChange} />,
  );
  await fireEvent.press(screen.getByTestId("tv-nav-libraries"));
  expect(onTabChange).toHaveBeenCalledWith("(libraries)");
  const ids = screen
    .getAllByLabelText(/Inicio|Buscar|Biblioteca/)
    .map((n) => n.props.accessibilityLabel);
  expect(ids[0]).toBe("Buscar");
});

it("shows the labels while focused and folds after the focus leaves", async () => {
  await render(
    <TVSideNav tabs={tabs} activeTabKey='(home)' onTabChange={() => {}} />,
  );
  expect(screen.queryByText("Inicio")).toBeNull();
  await fireEvent(screen.getByTestId("tv-nav-home"), "focus");
  await act(async () => {
    jest.advanceTimersByTime(500);
  });
  expect(screen.getByText("Inicio")).toBeTruthy();
  await fireEvent(screen.getByTestId("tv-nav-home"), "blur");
  await act(async () => {
    jest.advanceTimersByTime(500);
  });
  expect(screen.queryByText("Inicio")).toBeNull();
});

it("stays folded when the focus only passes through", async () => {
  await render(
    <TVSideNav tabs={tabs} activeTabKey='(home)' onTabChange={() => {}} />,
  );
  await fireEvent(screen.getByTestId("tv-nav-home"), "focus");
  await act(async () => {
    jest.advanceTimersByTime(50);
  });
  expect(screen.queryByText("Inicio")).toBeNull();
  await fireEvent(screen.getByTestId("tv-nav-home"), "blur");
  await act(async () => {
    jest.advanceTimersByTime(1000);
  });
  expect(screen.queryByText("Inicio")).toBeNull();
});
