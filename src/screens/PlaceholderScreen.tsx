import React from "react";
import { Text, View, useColorScheme } from "react-native";

export default function PlaceholderScreen() {
  const isDark = useColorScheme() === "dark";
  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: isDark ? "#0B0F14" : "#fff",
      }}
    >
      <Text style={{ fontFamily: "Faustina_700Bold" }}>Màn này làm sau</Text>
    </View>
  );
}
