import React, { useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { upsertCurrentBudget } from "../services/budgets"; // thêm dòng này
import Toast from "react-native-toast-message"; // nếu bạn đã dùng Toast ở app

export const SETUP_BUDGET_DONE_KEY = "setup_budget_done";

type Props = { navigation: any };

export default function SetupBudgetScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === "dark";

  const bg = isDark ? "#0B0F14" : "#FFFFFF";
  const text = isDark ? "rgba(255,255,255,0.92)" : "rgba(0,0,0,0.82)";
  const muted = isDark ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.55)";
  const card = isDark ? "rgba(255,255,255,0.06)" : "#F6F6F6";
  const btn = "#4EECA5";

  const [budget, setBudget] = useState("");
  const [threshold, setThreshold] = useState<70 | 80 | 90 | 100>(80);

  const levels = useMemo(
    () => [
      { v: 70 as const, label: "Cảnh báo sớm" },
      { v: 80 as const, label: "Khuyến dùng" },
      { v: 90 as const, label: "Cảnh báo muộn" },
      { v: 100 as const, label: "Chỉ khi vượt quá" },
    ],
    []
  );

  const save = async () => {
    const n = Number(budget.replace(/[^\d]/g, ""));
    if (!n || n <= 0) {
      Alert.alert("Thiếu ngân sách", "Bạn hãy nhập ngân sách tháng (VND).");
      return;
    }

    try {
      await upsertCurrentBudget({
        limitAmount: n,
        alertThreshold: threshold,
        notifyInApp: true,
        notifyEmail: false,
      });

      Toast.show({ type: "success", text1: "Đã lưu thiết lập ngân sách" });
      navigation.reset({
        index: 0,
        routes: [{ name: "Main", params: { screen: "HomeTab" } }],
      });
    } catch (e) {
      Toast.show({ type: "error", text1: "Lưu ngân sách thất bại" });
    }
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: bg, paddingTop: insets.top + 8 },
      ]}
    >
      <Text style={[styles.h1, { color: text }]}>Thiết lập ngân sách</Text>
      <Text style={[styles.sub, { color: muted }]}>
        Hoàn tất thiết lập tài khoản của bạn và tận hưởng
      </Text>

      <View
        style={[
          styles.tipCard,
          {
            backgroundColor: isDark
              ? "rgba(78,236,165,0.12)"
              : "rgba(78,236,165,0.18)",
          },
        ]}
      >
        <Ionicons
          name="notifications"
          size={18}
          color={text}
          style={{ marginTop: 2 }}
        />
        <Text style={[styles.tipText, { color: muted }]}>
          Thiết lập ngân sách hàng tháng để theo dõi chi tiêu của bạn. Bạn sẽ
          nhận được cảnh báo khi chi tiêu vượt quá ngưỡng bạn đã chọn.
        </Text>
      </View>

      <View style={[styles.mainCard, { backgroundColor: card }]}>
        <Text style={[styles.label, { color: text }]}>
          Ngân sách hàng tháng (VND)
        </Text>
        <TextInput
          value={budget}
          onChangeText={setBudget}
          keyboardType="number-pad"
          placeholder="đ"
          placeholderTextColor={muted}
          style={[
            styles.input,
            {
              backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "#DDDDDD",
              color: text,
            },
          ]}
        />

        <Text style={[styles.label, { color: text, marginTop: 14 }]}>
          Ngưỡng cảnh báo vượt hạn mức
        </Text>

        <View style={{ gap: 10 }}>
          {levels.map((it) => {
            const active = it.v === threshold;
            return (
              <Pressable
                key={it.v}
                onPress={() => setThreshold(it.v)}
                style={[
                  styles.levelRow,
                  {
                    backgroundColor: active
                      ? "rgba(78,236,165,0.45)"
                      : isDark
                      ? "rgba(255,255,255,0.06)"
                      : "#D9D9D9",
                    borderColor: active
                      ? "rgba(78,236,165,0.9)"
                      : "transparent",
                  },
                ]}
              >
                <Text style={[styles.levelLeft, { color: text }]}>{it.v}%</Text>
                <Text style={[styles.levelRight, { color: muted }]}>
                  {it.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.note, { color: muted }]}>
          Bạn sẽ nhận được thông báo khi chi tiêu đạt {threshold}% ngân sách
        </Text>

        <Pressable
          onPress={save}
          style={({ pressed }) => [
            styles.btn,
            { backgroundColor: btn, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Text style={styles.btnText}>Hoàn tất thiết lập</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 18 },
  h1: {
    marginTop: 10,
    textAlign: "center",
    fontFamily: "Faustina_700Bold",
    fontSize: 20,
  },
  sub: {
    marginTop: 6,
    textAlign: "center",
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
  },

  tipCard: {
    marginTop: 14,
    borderRadius: 14,
    padding: 14,
    flexDirection: "row",
    gap: 10,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
    elevation: 7,
  },
  tipText: {
    flex: 1,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
    lineHeight: 17,
  },

  mainCard: {
    marginTop: 14,
    borderRadius: 14,
    padding: 14,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
    elevation: 8,
  },

  label: { fontFamily: "Faustina_700Bold", fontSize: 13.5, marginBottom: 8 },
  input: {
    height: 40,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontFamily: "Faustina_700Bold",
    fontSize: 13,
  },

  levelRow: {
    height: 40,
    borderRadius: 10,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
  },
  levelLeft: { width: 44, fontFamily: "Faustina_700Bold", fontSize: 13 },
  levelRight: { fontFamily: "Faustina_500Medium", fontSize: 12.5 },

  note: {
    marginTop: 10,
    fontFamily: "Faustina_400Regular",
    fontSize: 12,
    textAlign: "center",
  },

  btn: {
    marginTop: 14,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 10,
  },
  btnText: { fontFamily: "Faustina_700Bold", fontSize: 14.5, color: "#0E1B13" },
});
