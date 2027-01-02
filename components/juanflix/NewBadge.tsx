import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";

/**
 * JuanFlix: Netflix's red "Recently added" tag, in the poster's top-right
 * corner (the TV draws the title under the poster, so the top stays free).
 */
export const NewBadge: React.FC<{ fontSize?: number }> = ({
  fontSize = 11,
}) => {
  const { t } = useTranslation();
  return (
    <View pointerEvents='none' style={styles.corner}>
      <Text
        style={[styles.label, { fontSize }]}
        accessibilityElementsHidden
        importantForAccessibility='no'
      >
        {t("juanflix.recently_added_badge")}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  corner: {
    position: "absolute",
    top: 6,
    right: 6,
    backgroundColor: "#E50914",
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  // Android cut "NUEVO" at weight 800 on one line; bold measures right.
  label: { color: "white", fontWeight: "bold", letterSpacing: 0.5 },
});
