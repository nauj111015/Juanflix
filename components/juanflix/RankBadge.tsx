import { StyleSheet, Text, View } from "react-native";

/**
 * JuanFlix: the place of a title in the Top 10 row, a big outlined number in
 * the poster's bottom-left corner.
 */
export const RankBadge: React.FC<{
  rank: number;
  size?: number;
  /** Top on TV, where the title sits under the poster. */
  placement?: "top" | "bottom";
}> = ({ rank, size = 56, placement = "bottom" }) => (
  <View
    pointerEvents='none'
    style={[styles.corner, placement === "top" ? styles.top : styles.bottom]}
  >
    <Text
      accessibilityElementsHidden
      importantForAccessibility='no'
      style={[styles.number, { fontSize: size, lineHeight: size * 1.05 }]}
    >
      {rank}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  corner: { position: "absolute", left: 6 },
  bottom: { bottom: -4 },
  top: { top: 0 },
  number: {
    color: "white",
    fontWeight: "900",
    textShadowColor: "rgba(0,0,0,0.9)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
});
