import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLOR_OPTIONS, GREEN } from "../../screens/groups/groupUi";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

export function IconPickerRow({
  label,
  value,
  options,
  onChange,
  ui,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (v: string) => void;
  ui: any;
}) {
  return (
    <View style={{ marginTop: 12 }}>
      <Text style={[styles.label, { color: ui.text }]}>{label}</Text>
      <View style={styles.row}>
        {options.map((icon) => {
          const active = value === icon;
          return (
            <Pressable
              key={icon}
              onPress={() => onChange(icon)}
              style={[
                styles.iconBtn,
                {
                  backgroundColor: active ? "rgba(78,236,165,0.22)" : ui.input,
                  borderColor: active ? GREEN : ui.border,
                },
              ]}
            >
              <Ionicons
                name={icon as IconName}
                size={20}
                color={active ? GREEN : ui.muted}
              />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function ColorPickerRow({
  label,
  value,
  onChange,
  ui,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  ui: any;
}) {
  return (
    <View style={{ marginTop: 12 }}>
      <Text style={[styles.label, { color: ui.text }]}>{label}</Text>
      <View style={styles.row}>
        {COLOR_OPTIONS.map((color) => {
          const active = value === color;
          return (
            <Pressable
              key={color}
              onPress={() => onChange(color)}
              style={[
                styles.colorBtn,
                {
                  backgroundColor: color,
                  borderColor: active ? ui.text : "rgba(255,255,255,0.9)",
                  transform: [{ scale: active ? 1.08 : 1 }],
                },
              ]}
            >
              {active && (
                <Ionicons name="checkmark" size={14} color="#FFFFFF" />
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13,
  },
  row: {
    marginTop: 8,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  colorBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
});
