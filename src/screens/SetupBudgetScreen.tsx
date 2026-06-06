import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as SecureStore from "expo-secure-store";
import Toast from "react-native-toast-message";

import { upsertCurrentBudget } from "../services/budgets";

const GREEN = "#4EECA5";
const RED = "#EF4444";

export const SETUP_BUDGET_DONE_KEY = "setup_budget_done";

type Props = { navigation: any };

type Threshold = 70 | 80 | 90 | 100;

type Palette = {
  bg: string;
  card: string;
  input: string;
  text: string;
  muted: string;
  subtle: string;
  border: string;
  danger: string;
  warning: string;
};

function getPalette(isDark: boolean): Palette {
  return isDark
    ? {
        bg: "#020617",
        card: "rgba(15,23,42,0.96)",
        input: "rgba(30,41,59,0.92)",
        text: "rgba(248,250,252,0.98)",
        muted: "rgba(148,163,184,0.86)",
        subtle: "rgba(148,163,184,0.56)",
        border: "rgba(148,163,184,0.25)",
        danger: "#F97373",
        warning: "#F59E0B",
      }
    : {
        bg: "#F3F6F5",
        card: "#FFFFFF",
        input: "#EEF3F1",
        text: "#0F172A",
        muted: "rgba(15,23,42,0.58)",
        subtle: "rgba(15,23,42,0.36)",
        border: "rgba(15,23,42,0.08)",
        danger: RED,
        warning: "#F59E0B",
      };
}

function parseMoney(value: string) {
  const n = Number(String(value || "").replace(/[^\d]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function formatVnd(n: number) {
  return Number(n || 0).toLocaleString("vi-VN") + " đ";
}

export default function SetupBudgetScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === "dark";
  const ui = useMemo(() => getPalette(isDark), [isDark]);
  const shadow = isDark ? styles.darkShadow : styles.shadow;

  const [budget, setBudget] = useState("");
  const [threshold, setThreshold] = useState<Threshold>(80);
  const [saving, setSaving] = useState(false);

  const amount = parseMoney(budget);
  const progressWidth = `${threshold}%` as any;

  const levels = useMemo(
    () => [
      {
        v: 70 as const,
        label: "Cảnh báo sớm",
        desc: "Phù hợp nếu bạn muốn kiểm soát chi tiêu chặt.",
      },
      {
        v: 80 as const,
        label: "Khuyến nghị",
        desc: "Mức cân bằng cho hầu hết người dùng.",
      },
      {
        v: 90 as const,
        label: "Cảnh báo muộn",
        desc: "Phù hợp khi ngân sách linh hoạt hơn.",
      },
      {
        v: 100 as const,
        label: "Khi chạm hạn mức",
        desc: "Chỉ cảnh báo khi đã chạm hoặc vượt ngân sách.",
      },
    ],
    [],
  );

  const save = async () => {
    if (!amount || amount <= 0) {
      Alert.alert("Thiếu ngân sách", "Bạn hãy nhập ngân sách tháng hợp lệ.");
      return;
    }

    try {
      setSaving(true);

      await upsertCurrentBudget({
        limitAmount: amount,
        alertThreshold: threshold,
        notifyInApp: true,
        notifyEmail: false,
      });

      await SecureStore.setItemAsync(SETUP_BUDGET_DONE_KEY, "1");

      Toast.show({
        type: "success",
        text1: "Đã lưu thiết lập ngân sách",
      });

      navigation.reset({
        index: 0,
        routes: [{ name: "Main", params: { screen: "HomeTab" } }],
      });
    } catch (e: any) {
      Toast.show({
        type: "error",
        text1: e?.response?.data?.message ?? "Lưu ngân sách thất bại",
      });
    } finally {
      setSaving(false);
    }
  };

  const skip = async () => {
    await SecureStore.setItemAsync(SETUP_BUDGET_DONE_KEY, "1");

    navigation.reset({
      index: 0,
      routes: [{ name: "Main", params: { screen: "HomeTab" } }],
    });
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: ui.bg }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: insets.top + 14,
          paddingBottom: insets.bottom + 26,
          paddingHorizontal: 18,
        }}
      >
        <LinearGradient
          colors={
            isDark
              ? ["rgba(78,236,165,0.28)", "rgba(34,197,94,0.10)", "transparent"]
              : ["rgba(78,236,165,0.42)", "rgba(34,197,94,0.14)", "transparent"]
          }
          style={styles.glow}
        />

        <View style={styles.brandRow}>
          <View
            style={[
              styles.brandPill,
              { backgroundColor: ui.card, borderColor: ui.border },
              shadow,
            ]}
          >
            <Ionicons name="wallet-outline" size={15} color={GREEN} />
            <Text style={[styles.brandText, { color: ui.text }]}>BudgetF</Text>
          </View>

          <Pressable onPress={skip}>
            <Text style={[styles.skipTop, { color: ui.muted }]}>Bỏ qua</Text>
          </Pressable>
        </View>

        <View style={styles.hero}>
          <Text style={[styles.kicker, { color: GREEN }]}>Bước 2/2</Text>
          <Text style={[styles.title, { color: ui.text }]}>
            Đặt ngân sách tháng
          </Text>
          <Text style={[styles.subtitle, { color: ui.muted }]}>
            Thiết lập hạn mức để app tự theo dõi, cảnh báo và giúp bạn kiểm soát
            chi tiêu tốt hơn.
          </Text>
        </View>

        <LinearGradient
          colors={
            isDark
              ? ["rgba(78,236,165,0.24)", "rgba(15,23,42,0.98)"]
              : ["rgba(78,236,165,0.38)", "#FFFFFF"]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.previewCard,
            { borderColor: isDark ? ui.border : "rgba(78,236,165,0.32)" },
            shadow,
          ]}
        >
          <View style={styles.previewTop}>
            <View style={styles.previewIcon}>
              <Ionicons name="pie-chart-outline" size={28} color="#063B2B" />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={[styles.previewLabel, { color: ui.muted }]}>
                Ngân sách dự kiến
              </Text>

              <Text style={[styles.previewAmount, { color: ui.text }]}>
                {amount > 0 ? formatVnd(amount) : "0 đ"}
              </Text>

              <Text style={[styles.previewDesc, { color: ui.muted }]}>
                Cảnh báo khi đạt {threshold}% hạn mức
              </Text>
            </View>
          </View>

          <View style={[styles.track, { backgroundColor: ui.input }]}>
            <View
              style={[
                styles.progress,
                {
                  width: progressWidth,
                  backgroundColor:
                    threshold >= 100
                      ? ui.danger
                      : threshold >= 90
                        ? ui.warning
                        : GREEN,
                },
              ]}
            />
          </View>

          <View style={styles.previewBottom}>
            <Text style={[styles.previewBottomText, { color: ui.muted }]}>
              0%
            </Text>
            <Text style={[styles.previewBottomText, { color: ui.muted }]}>
              {threshold}%
            </Text>
            <Text style={[styles.previewBottomText, { color: ui.muted }]}>
              100%
            </Text>
          </View>
        </LinearGradient>

        <View
          style={[
            styles.card,
            { backgroundColor: ui.card, borderColor: ui.border },
            shadow,
          ]}
        >
          <Text style={[styles.sectionTitle, { color: ui.text }]}>
            Cấu hình ngân sách
          </Text>

          <Text style={[styles.label, { color: ui.text }]}>
            Hạn mức chi tiêu tháng
          </Text>

          <View
            style={[
              styles.amountBox,
              { backgroundColor: ui.input, borderColor: ui.border },
            ]}
          >
            <Text style={styles.currency}>₫</Text>

            <TextInput
              value={budget}
              onChangeText={(t) => setBudget(t.replace(/[^\d]/g, ""))}
              keyboardType="number-pad"
              placeholder="Nhập ngân sách"
              placeholderTextColor={ui.muted}
              style={[styles.amountInput, { color: ui.text }]}
            />
          </View>

          <Text style={[styles.amountHint, { color: ui.muted }]}>
            {amount > 0
              ? `Bạn đang đặt hạn mức ${formatVnd(amount)} cho tháng hiện tại.`
              : "Ví dụ: 3000000, 5000000, 10000000..."}
          </Text>

          <Text style={[styles.label, { color: ui.text, marginTop: 16 }]}>
            Ngưỡng cảnh báo
          </Text>

          <View style={styles.levelList}>
            {levels.map((item) => {
              const active = item.v === threshold;

              return (
                <Pressable
                  key={item.v}
                  onPress={() => setThreshold(item.v)}
                  style={[
                    styles.levelRow,
                    {
                      backgroundColor: active
                        ? "rgba(78,236,165,0.18)"
                        : ui.input,
                      borderColor: active ? GREEN : ui.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.percentBadge,
                      {
                        backgroundColor: active
                          ? GREEN
                          : "rgba(148,163,184,0.16)",
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.percentText,
                        { color: active ? "#063B2B" : ui.muted },
                      ]}
                    >
                      {item.v}%
                    </Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={[styles.levelTitle, { color: ui.text }]}>
                      {item.label}
                    </Text>
                    <Text style={[styles.levelDesc, { color: ui.muted }]}>
                      {item.desc}
                    </Text>
                  </View>

                  <Ionicons
                    name={active ? "checkmark-circle" : "ellipse-outline"}
                    size={20}
                    color={active ? GREEN : ui.subtle}
                  />
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.tipBox, { backgroundColor: `${GREEN}14` }]}>
            <Ionicons name="notifications-outline" size={16} color={GREEN} />
            <Text style={[styles.tipText, { color: ui.muted }]}>
              Khi chi tiêu đạt {threshold}% ngân sách, app sẽ tạo thông báo cảnh
              báo trong ứng dụng.
            </Text>
          </View>

          <View style={styles.actionRow}>
            <Pressable
              onPress={skip}
              disabled={saving}
              style={[
                styles.secondaryBtn,
                {
                  backgroundColor: ui.input,
                  borderColor: ui.border,
                  opacity: saving ? 0.6 : 1,
                },
              ]}
            >
              <Text style={[styles.secondaryText, { color: ui.text }]}>
                Bỏ qua
              </Text>
            </Pressable>

            <Pressable
              disabled={saving || !amount}
              onPress={save}
              style={[
                styles.primaryBtn,
                {
                  backgroundColor: GREEN,
                  opacity: saving || !amount ? 0.65 : 1,
                },
              ]}
            >
              {saving ? (
                <ActivityIndicator color="#063B2B" />
              ) : (
                <>
                  <Text style={styles.primaryText}>Hoàn tất</Text>
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={18}
                    color="#063B2B"
                  />
                </>
              )}
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  glow: {
    position: "absolute",
    top: -120,
    left: -90,
    right: -90,
    height: 330,
    borderBottomLeftRadius: 180,
    borderBottomRightRadius: 180,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandPill: {
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  brandText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 12.5,
  },
  skipTop: {
    fontFamily: "Faustina_700Bold",
    fontSize: 12.5,
  },
  hero: {
    alignItems: "center",
    marginTop: 32,
    marginBottom: 18,
  },
  kicker: {
    fontFamily: "Faustina_700Bold",
    fontSize: 12.5,
  },
  title: {
    marginTop: 6,
    fontFamily: "Faustina_700Bold",
    fontSize: 30,
    textAlign: "center",
    letterSpacing: -0.7,
  },
  subtitle: {
    marginTop: 8,
    maxWidth: 320,
    textAlign: "center",
    fontFamily: "Faustina_400Regular",
    fontSize: 13.5,
    lineHeight: 19,
  },
  previewCard: {
    borderRadius: 28,
    borderWidth: 1,
    padding: 16,
    overflow: "hidden",
  },
  previewTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  previewIcon: {
    width: 60,
    height: 60,
    borderRadius: 23,
    backgroundColor: GREEN,
    alignItems: "center",
    justifyContent: "center",
  },
  previewLabel: {
    fontFamily: "Faustina_500Medium",
    fontSize: 12.5,
  },
  previewAmount: {
    marginTop: 3,
    fontFamily: "Faustina_700Bold",
    fontSize: 27,
    letterSpacing: -0.5,
  },
  previewDesc: {
    marginTop: 4,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
  },
  track: {
    marginTop: 15,
    height: 9,
    borderRadius: 999,
    overflow: "hidden",
  },
  progress: {
    height: "100%",
    borderRadius: 999,
  },
  previewBottom: {
    marginTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  previewBottomText: {
    fontFamily: "Faustina_400Regular",
    fontSize: 11.5,
  },
  card: {
    marginTop: 14,
    borderRadius: 26,
    borderWidth: 1,
    padding: 16,
  },
  sectionTitle: {
    fontFamily: "Faustina_700Bold",
    fontSize: 15.5,
    marginBottom: 14,
  },
  label: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13,
    marginBottom: 8,
  },
  amountBox: {
    height: 56,
    borderRadius: 21,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  currency: {
    fontFamily: "Faustina_700Bold",
    fontSize: 22,
    color: GREEN,
  },
  amountInput: {
    flex: 1,
    fontFamily: "Faustina_700Bold",
    fontSize: 21,
  },
  amountHint: {
    marginTop: 7,
    fontFamily: "Faustina_400Regular",
    fontSize: 12,
  },
  levelList: {
    gap: 9,
  },
  levelRow: {
    borderRadius: 19,
    borderWidth: 1,
    padding: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  percentBadge: {
    width: 46,
    height: 38,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  percentText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 12.5,
  },
  levelTitle: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13.2,
  },
  levelDesc: {
    marginTop: 2,
    fontFamily: "Faustina_400Regular",
    fontSize: 11.5,
    lineHeight: 15.5,
  },
  tipBox: {
    marginTop: 15,
    borderRadius: 16,
    padding: 11,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  tipText: {
    flex: 1,
    fontFamily: "Faustina_400Regular",
    fontSize: 12,
    lineHeight: 17,
  },
  actionRow: {
    marginTop: 18,
    flexDirection: "row",
    gap: 12,
  },
  secondaryBtn: {
    flex: 1,
    height: 47,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13.5,
  },
  primaryBtn: {
    flex: 1.4,
    height: 47,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  primaryText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 14.5,
    color: "#063B2B",
  },
  shadow: {
    shadowColor: "#0F172A",
    shadowOpacity: 0.09,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  darkShadow: {
    shadowColor: "#000",
    shadowOpacity: 0.24,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
});
