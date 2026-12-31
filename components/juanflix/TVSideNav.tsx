import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { usePathname } from "expo-router";
import React from "react";
import { Animated, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Text } from "@/components/common/Text";
import type { TVNavBarProps } from "@/components/tv/TVNavBar";
import {
  TV_SIDE_NAV_FOLD_DELAY_MS,
  TV_SIDE_NAV_FOLDED_WIDTH,
  TV_SIDE_NAV_OPEN_DELAY_MS,
  TV_SIDE_NAV_OPEN_WIDTH,
  TV_SIDE_NAV_PAGE_CHANGE_QUIET_MS,
} from "@/constants/JuanFlix";
import { useScaledTVTypography } from "@/constants/TVTypography";
import { scaleSize } from "@/utils/scaleSize";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

const ICONS: Record<string, IconName> = {
  "(search)": "search",
  "(home)": "home",
  "(tv-favorites)": "add-circle-outline",
  "(tv-watchlists)": "list",
  "(libraries)": "film-outline",
  "(tv-settings)": "settings-outline",
};

// Search first, as streaming apps list it; the rest keeps the bar's order.
const ordered = (tabs: TVNavBarProps["tabs"]) => [
  ...tabs.filter((t) => t.key === "(search)"),
  ...tabs.filter((t) => t.key !== "(search)"),
];

const SideNavItem: React.FC<{
  label: string;
  icon: IconName;
  isActive: boolean;
  open: boolean;
  hasTVPreferredFocus: boolean;
  testID: string;
  onSelect: () => void;
  onFocus: () => void;
  onBlur: () => void;
}> = ({
  label,
  icon,
  isActive,
  open,
  hasTVPreferredFocus,
  testID,
  onSelect,
  onFocus,
  onBlur,
}) => {
  const typography = useScaledTVTypography();
  const [focused, setFocused] = React.useState(false);
  const color = focused ? "#000" : isActive ? "#fff" : "rgba(255,255,255,0.6)";
  return (
    <Pressable
      testID={testID}
      accessibilityLabel={label}
      onPress={onSelect}
      onFocus={() => {
        setFocused(true);
        onFocus();
      }}
      onBlur={() => {
        setFocused(false);
        onBlur();
      }}
      hasTVPreferredFocus={hasTVPreferredFocus}
      style={[
        styles.item,
        {
          backgroundColor: focused ? "rgba(255,255,255,0.95)" : "transparent",
          paddingHorizontal: scaleSize(14),
          paddingVertical: scaleSize(12),
          borderRadius: scaleSize(12),
        },
      ]}
    >
      <Ionicons name={icon} size={scaleSize(30)} color={color} />
      {isActive && !focused && !open && <View style={styles.activeDot} />}
      {open && (
        <Text
          numberOfLines={1}
          style={{
            marginLeft: scaleSize(18),
            fontSize: typography.heading,
            color,
            fontWeight: isActive || focused ? "700" : "400",
          }}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
};

/**
 * JuanFlix: the TV menu as a column of icons on the left edge, the way
 * streaming apps lay theirs out. It opens with the labels while the focus is
 * in it, over a dark shade, and folds back to the icons when the focus moves
 * to the page. Same props as the top bar it replaces (TVNavBar).
 */
export const TVSideNav: React.FC<TVNavBarProps> = ({
  tabs,
  activeTabKey,
  onTabChange,
}) => {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = React.useState(false);
  const width = React.useRef(
    new Animated.Value(scaleSize(TV_SIDE_NAV_FOLDED_WIDTH)),
  ).current;
  const foldTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const openTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  // A page that opens or closes hands the focus to the rail while it fades;
  // that is not the user going to the menu.
  const pathname = usePathname();
  const lastPageChange = React.useRef(0);
  React.useEffect(() => {
    lastPageChange.current = Date.now();
  }, [pathname]);

  React.useEffect(() => {
    Animated.timing(width, {
      toValue: scaleSize(
        open ? TV_SIDE_NAV_OPEN_WIDTH : TV_SIDE_NAV_FOLDED_WIDTH,
      ),
      duration: 160,
      useNativeDriver: false,
    }).start();
  }, [open, width]);

  React.useEffect(
    () => () => {
      if (foldTimer.current) clearTimeout(foldTimer.current);
      if (openTimer.current) clearTimeout(openTimer.current);
    },
    [],
  );

  const handleFocus = React.useCallback(() => {
    // Moving from one item to the next blurs one before focusing the other.
    if (foldTimer.current) clearTimeout(foldTimer.current);
    if (openTimer.current) clearTimeout(openTimer.current);
    if (
      Date.now() - lastPageChange.current <
      TV_SIDE_NAV_PAGE_CHANGE_QUIET_MS
    ) {
      return;
    }
    // Opening a title hands the focus to the rail for an instant while the
    // new page mounts; open only when it stays, or the rail flashes open.
    openTimer.current = setTimeout(
      () => setOpen(true),
      TV_SIDE_NAV_OPEN_DELAY_MS,
    );
  }, []);
  const handleBlur = React.useCallback(() => {
    if (openTimer.current) clearTimeout(openTimer.current);
    if (foldTimer.current) clearTimeout(foldTimer.current);
    foldTimer.current = setTimeout(
      () => setOpen(false),
      TV_SIDE_NAV_FOLD_DELAY_MS,
    );
  }, []);

  if (tabs.length === 0) return null;

  return (
    <Animated.View
      testID='tv-side-nav'
      // Items sit in the middle of the screen height, as HBO Max and Netflix do.
      style={[
        styles.rail,
        { width, paddingTop: insets.top, justifyContent: "center" },
      ]}
    >
      <LinearGradient
        pointerEvents='none'
        colors={
          open
            ? ["rgba(0,0,0,0.95)", "rgba(0,0,0,0.85)"]
            : ["rgba(0,0,0,0.75)", "rgba(0,0,0,0)"]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={{ gap: scaleSize(10), paddingHorizontal: scaleSize(8) }}>
        {ordered(tabs).map((tab) => (
          <SideNavItem
            key={tab.key}
            label={tab.label}
            icon={ICONS[tab.key] ?? "ellipse-outline"}
            isActive={tab.key === activeTabKey}
            open={open}
            hasTVPreferredFocus={tab.key === activeTabKey}
            testID={`tv-nav-${tab.key.replace(/[()]/g, "")}`}
            onSelect={() => onTabChange(tab.key)}
            onFocus={handleFocus}
            onBlur={handleBlur}
          />
        ))}
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  rail: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    zIndex: 1000,
    overflow: "hidden",
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
  },
  activeDot: {
    position: "absolute",
    left: 2,
    width: 4,
    height: 18,
    borderRadius: 2,
    backgroundColor: "#fff",
  },
});
