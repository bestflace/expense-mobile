import React from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { GREEN } from "../../screens/groups/groupUi";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

type Props = {
  icon?: string | null;
  color?: string | null;
  size?: number;
  bgOpacity?: number;
};

function hexToRgba(hex: string, opacity: number) {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return `rgba(78,236,165,${opacity})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${opacity})`;
}

export default function IconBubble({
  icon = "wallet-outline",
  color = GREEN,
  size = 44,
  bgOpacity = 0.16,
}: Props) {
  const safeColor = color || GREEN;

  return (
    <View
      style={[
        styles.wrap,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.38),
          backgroundColor: hexToRgba(safeColor, bgOpacity),
          borderColor: hexToRgba(safeColor, 0.28),
        },
      ]}
    >
      <Ionicons
        name={icon as IconName}
        size={Math.round(size * 0.5)}
        color={safeColor}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
