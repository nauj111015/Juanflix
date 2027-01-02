import { readFileSync } from "node:fs";
import { join } from "node:path";

// Android TV draws TVTabLayout, not NativeTabsLayout. Without the update
// check in it, a TV never offered a new release (Juan's Fire TV sat on an
// old one). The layout needs the whole provider stack to render, so this
// reads its source instead.
test("the Android TV layout mounts the update check and the opening sound", () => {
  const source = readFileSync(
    join(__dirname, "../../app/(auth)/(tabs)/_layout.tsx"),
    "utf8",
  );
  const start = source.indexOf("function TVTabLayout()");
  const end = source.indexOf("function NativeTabsLayout()");
  const tvLayout = source.slice(start, end);
  expect(tvLayout).toContain("<UpdatePrompt />");
  expect(tvLayout).toContain("<StartupSound waitForTVHome />");
});
