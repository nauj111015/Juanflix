import { Stack, useSegments } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";
import { useCallback, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Platform, View } from "react-native";
import { SystemBars } from "react-native-edge-to-edge";
import { StartupSound } from "@/components/juanflix/StartupSound";
import { TVSideNav } from "@/components/juanflix/TVSideNav";
import { RouteErrorBoundary } from "@/components/RouteErrorBoundary";
import { TabsIndexGate } from "@/components/TabsIndexGate";
import type { TVNavBarTab } from "@/components/tv/TVNavBar";
import useRouter from "@/hooks/useAppRouter";
import { useOrientation } from "@/hooks/useOrientation";
import {
  isAtTabRoot,
  isTabRoute,
  useTVHomeBackHandler,
  useTVTabRootBackHandler,
} from "@/hooks/useTVBackHandler";
import { useSettings } from "@/utils/atoms/settings";
import { eventBus } from "@/utils/eventBus";
import {
  isTVTabGone,
  showsWatchlists,
  type TVTabGroup,
  tvTabGroups,
} from "@/utils/tvTabs";

// Music components are not available on tvOS (TrackPlayer not supported)
const MiniPlayerBar = Platform.isTV
  ? () => null
  : require("@/components/music/MiniPlayerBar").MiniPlayerBar;
const MusicPlaybackEngine = Platform.isTV
  ? () => null
  : require("@/components/music/MusicPlaybackEngine").MusicPlaybackEngine;
const ProfilePicker = Platform.isTV
  ? () => null
  : require("@/components/juanflix/ProfilePicker").ProfilePicker;
// The TV offers updates through a navigation modal: RN's Modal breaks focus.
const UpdatePrompt = Platform.isTV
  ? require("@/components/juanflix/TVUpdateCheck").TVUpdateCheck
  : require("@/components/juanflix/UpdatePrompt").UpdatePrompt;
// Downloads are a phone feature.
const WatchedDownloadsCleaner = Platform.isTV
  ? () => null
  : require("@/components/juanflix/WatchedDownloadsCleaner")
      .WatchedDownloadsCleaner;

// Catches a crash in this layout or a nested one before it reaches the root
// boundary. The fallback replaces the whole navigator, tab bar included, and
// retry remounts it fresh; the session, providers and root layout survive.
export { RouteErrorBoundary as ErrorBoundary };

export const unstable_settings = {
  // Both navigators below open on (home); Expo Router 58 reads the initial
  // route from the layout's anchor rather than an initialRouteName prop.
  anchor: "(home)",
  // A screen that crashes shows the fallback in its own place: the tab bar
  // and the other tabs stay, and retry renders only that screen again.
  // Covered by components/RouteErrorBoundary.test.tsx.
  screenErrorBoundary: RouteErrorBoundary,
};

function TVTabLayout() {
  const { t } = useTranslation();
  const segments = useSegments();
  const router = useRouter();

  const currentTab = segments.find(isTabRoute);
  const atTabRoot = isAtTabRoot(segments);
  const { settings } = useSettings();
  const watchlists = showsWatchlists(settings);

  const tabs: TVNavBarTab[] = useMemo(() => {
    const labels: Record<TVTabGroup, string> = {
      "(home)": t("tabs.home"),
      "(search)": t("tabs.search"),
      "(tv-favorites)": t("tabs.favorites"),
      "(tv-watchlists)": t("watchlists.title"),
      "(libraries)": t("tabs.library"),
      "(tv-settings)": t("tabs.settings"),
    };
    return tvTabGroups(watchlists).map((key) => ({ key, label: labels[key] }));
  }, [t, watchlists]);

  const activeTabKey = currentTab ?? "(home)";

  const handleTabChange = useCallback(
    (key: string) => {
      if (key === currentTab) return;

      if (key === "(home)") eventBus.emit("scrollToTop");
      if (key === "(search)") eventBus.emit("searchTabPressed");

      // JuanFlix: Home stays mounted under the other sections, so going back
      // to it is instant instead of rebuilding every row (slow on a Fire TV).
      // The stack never holds more than Home and one other section.
      if (key === "(home)") {
        router.dismissTo("/(auth)/(tabs)/(home)");
      } else if (currentTab === "(home)") {
        router.push(`/(auth)/(tabs)/${key}`);
      } else {
        router.replace(`/(auth)/(tabs)/${key}`);
      }
    },
    [currentTab, router],
  );

  const navigateHome = useCallback(() => {
    router.dismissTo("/(auth)/(tabs)/(home)");
  }, [router]);
  useTVTabRootBackHandler(navigateHome, atTabRoot, currentTab);

  // A settings refresh can take Watchlists out of the bar while it is open;
  // tvOS's native tabs handle that themselves, this JS bar does not.
  const tabGone = isTVTabGone(currentTab, watchlists);
  useEffect(() => {
    if (tabGone) navigateHome();
  }, [tabGone, navigateHome]);

  return (
    <View style={{ flex: 1 }}>
      <SystemBars hidden={false} style='light' />
      <Stack screenOptions={{ headerShown: false, animation: "none" }} />
      {/* JuanFlix: the menu is a column of icons on the left, not a top bar. */}
      <TVSideNav
        tabs={tabs}
        activeTabKey={activeTabKey}
        onTabChange={handleTabChange}
      />
      {/* JuanFlix: Android TV draws this layout, not NativeTabsLayout, so the
          update check and the opening sound have to live here too; without
          them a TV never offered a new release. */}
      <UpdatePrompt />
      <StartupSound waitForTVHome />
    </View>
  );
}

// Keeps the Menu key's interception in step with the route. It reads the
// segments, which change on every navigation, so it is a component of its own
// and the layout above it does not re-render with them.
function TVHomeBackHandler() {
  useTVHomeBackHandler();
  return null;
}

function NativeTabsLayout() {
  const { t } = useTranslation();
  const { settings } = useSettings();
  const watchlists = showsWatchlists(settings);

  // JuanFlix: the app opens in portrait on a phone, and turns freely on a
  // tablet; the player locks its own orientation while it is open.
  const { unlockOrientation } = useOrientation();
  useEffect(() => {
    void unlockOrientation();
  }, [unlockOrientation]);

  return (
    <View style={{ flex: 1 }}>
      <SystemBars hidden={false} style='light' />
      <NativeTabs
        sidebarAdaptable={false}
        backgroundColor='#000000'
        tintColor='#FFFFFF'
        indicatorColor='#2A2A2A'
      >
        <NativeTabs.Trigger
          name='(home)'
          listeners={{ tabPress: () => eventBus.emit("scrollToTop") }}
        >
          <NativeTabs.Trigger.Label>{t("tabs.home")}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf='house.fill'
            src={require("@/assets/icons/house.fill.png")}
          />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger
          name='(search)'
          // On tvOS the search role turns the tab into a bare magnifier; without
          // it the tab keeps its label, as the TV bar always had.
          role={Platform.isTV ? undefined : "search"}
          // A search tab that activates its field when selected is left when
          // the field closes: iOS goes back to the previous tab. Without the
          // activation iOS 27 folds the tab into the bar, hence prominent.
          disableAutomaticSearchActivation
          prominent={!Platform.isTV}
          listeners={{ tabPress: () => eventBus.emit("searchTabPressed") }}
        >
          <NativeTabs.Trigger.Label>
            {t("tabs.search")}
          </NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf='magnifyingglass'
            src={require("@/assets/icons/magnifyingglass.png")}
          />
        </NativeTabs.Trigger>
        {/* The TV bar keeps every section as a tab (utils/tvTabs.ts).
            tvOS reports focus coming back to the selected tab as a repeated
            selection, which pops the tab to its root: a page with nothing to
            focus yet, such as a watchlist while it loads, sends focus there at
            once and closed before it showed. */}
        <NativeTabs.Trigger
          name='(tv-favorites)'
          hidden={!Platform.isTV}
          disablePopToTop
        >
          <NativeTabs.Trigger.Label>
            {t("tabs.favorites")}
          </NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf='heart.fill' />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger
          name='(tv-watchlists)'
          hidden={!Platform.isTV || !watchlists}
          disablePopToTop
        >
          <NativeTabs.Trigger.Label>
            {t("watchlists.title")}
          </NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf='list.star' />
        </NativeTabs.Trigger>
        {/* tvOS can reselect Library while a row opens, popping its new page back to root.
            See https://docs.expo.dev/router/advanced/native-tabs/#dismiss-behavior. */}
        <NativeTabs.Trigger name='(libraries)' disablePopToTop={Platform.isTV}>
          <NativeTabs.Trigger.Label>
            {t("tabs.library")}
          </NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf='rectangle.stack.fill'
            src={require("@/assets/icons/rectangle.stack.fill.png")}
          />
        </NativeTabs.Trigger>
        {/* Favorites, watchlists, downloads, custom links, sessions and
            settings: the phone bar keeps four tabs, the rest is in this menu. */}
        <NativeTabs.Trigger
          name='(more)'
          hidden={Platform.isTV}
          testID='more-tab'
        >
          <NativeTabs.Trigger.Label>{t("tabs.more")}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf='ellipsis'
            src={require("@/assets/icons/ellipsis.png")}
          />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger
          name='(tv-settings)'
          hidden={!Platform.isTV}
          disablePopToTop
        >
          <NativeTabs.Trigger.Label>
            {t("tabs.settings")}
          </NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf='gearshape.fill' />
        </NativeTabs.Trigger>
      </NativeTabs>
      <MiniPlayerBar />
      <MusicPlaybackEngine />
      {/* Last, so it covers the tab bar too. */}
      <ProfilePicker />
      <UpdatePrompt />
      <WatchedDownloadsCleaner />
      <StartupSound />
    </View>
  );
}

// Covered by components/TabsIndexGate.test.tsx and components/TabsIndexGate.perf-test.tsx.
export default function TabLayout() {
  const isAndroidTV = Platform.isTV && Platform.OS === "android";
  return (
    <TabsIndexGate>
      <TVHomeBackHandler />
      {isAndroidTV ? <TVTabLayout /> : <NativeTabsLayout />}
    </TabsIndexGate>
  );
}
