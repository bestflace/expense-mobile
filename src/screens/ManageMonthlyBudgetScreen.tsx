import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Toast from "react-native-toast-message";

import {
  CurrentBudget,
  fetchCurrentBudgetAutoCarry,
  upsertCurrentBudget,
} from "../services/budgets";
import { useTheme } from "../theme/ThemeContext";

type Props = { navigation: any };

const GREEN = "#4EECA5";
const RED = "#EF4444";

const THRESHOLDS: Array<{
  label: string;
  value: 70 | 80 | 90 | 100;
  hint: string;
}> = [
  {
    label: "70%",
    value: 70,
    hint: "Cảnh báo sớm, phù hợp nếu muốn kiểm soát chặt.",
  },
  {
    label: "80%",
    value: 80,
    hint: "Mức cân bằng, được khuyến nghị cho hầu hết người dùng.",
  },
  {
    label: "90%",
    value: 90,
    hint: "Cảnh báo muộn, phù hợp nếu ngân sách linh hoạt.",
  },
  {
    label: "100%",
    value: 100,
    hint: "Chỉ cảnh báo khi chạm hoặc vượt hạn mức.",
  },
];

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
  if (isDark) {
    return {
      bg: "#020617",
      card: "rgba(15,23,42,0.96)",
      input: "rgba(30,41,59,0.92)",
      text: "rgba(248,250,252,0.98)",
      muted: "rgba(148,163,184,0.86)",
      subtle: "rgba(148,163,184,0.56)",
      border: "rgba(148,163,184,0.25)",
      danger: "#F97373",
      warning: "#F59E0B",
    };
  }

  return {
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

function parseAmount(t: string) {
  const raw = (t || "").replace(/[^\d]/g, "");
  const n = Number(raw || 0);
  return Number.isFinite(n) ? n : 0;
}

function formatMoney(n: number) {
  return `${Math.round(n || 0).toLocaleString("vi-VN")} đ`;
}

export default function ManageMonthlyBudgetScreen({ navigation }: Props) {
  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getPalette(isDark), [isDark]);
  const shadow = isDark ? styles.darkShadow : styles.shadow;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [budget, setBudget] = useState<CurrentBudget>({
    limitAmount: 0,
    alertThreshold: 80,
    notifyInApp: true,
    notifyEmail: false,
  });

  const [amountText, setAmountText] = useState("");

  const amount = parseAmount(amountText);
  const thresholdMeta =
    THRESHOLDS.find((x) => x.value === budget.alertThreshold) ?? THRESHOLDS[1];

  const load = useCallback(async () => {
    try {
      setLoading(true);

      const data = await fetchCurrentBudgetAutoCarry();

      const b = data ?? {
        limitAmount: 0,
        alertThreshold: 80,
        notifyInApp: true,
        notifyEmail: false,
      };

      setBudget(b);
      setAmountText(b.limitAmount ? String(Math.round(b.limitAmount)) : "");
    } catch {
      Toast.show({ type: "error", text1: "Không tải được ngân sách" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onSave = useCallback(async () => {
    const limitAmount = parseAmount(amountText);

    if (!limitAmount || limitAmount <= 0) {
      Toast.show({ type: "error", text1: "Hạn mức phải lớn hơn 0" });
      return;
    }

    try {
      setSaving(true);

      const updated = await upsertCurrentBudget({
        limitAmount,
        alertThreshold: budget.alertThreshold,
        notifyInApp: budget.notifyInApp,
        notifyEmail: budget.notifyEmail,
      });

      setBudget(updated);
      setAmountText(String(Math.round(updated.limitAmount)));

      Toast.show({ type: "success", text1: "Đã lưu ngân sách tháng" });
      navigation.goBack();
    } catch {
      Toast.show({ type: "error", text1: "Không lưu được ngân sách" });
    } finally {
      setSaving(false);
    }
  }, [amountText, budget, navigation]);

  if (loading) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: ui.bg }]}>
        <View style={styles.loadingScreen}>
          <ActivityIndicator size="large" color={GREEN} />
          <Text style={[styles.loadingText, { color: ui.muted }]}>
            Đang tải ngân sách...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: ui.bg }]}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => navigation.goBack()}
            style={[
              styles.backBtn,
              { backgroundColor: ui.card, borderColor: ui.border },
              shadow,
            ]}
          >
            <Ionicons name="chevron-back" size={24} color={ui.text} />
          </Pressable>

          <View style={{ flex: 1 }}>
            <Text style={[styles.h1, { color: ui.text }]}>Ngân sách tháng</Text>
            <Text style={[styles.h2, { color: ui.muted }]}>
              Thiết lập hạn mức chi tiêu cá nhân.
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.heroCard,
            { backgroundColor: ui.card, borderColor: ui.border },
            shadow,
          ]}
        >
          <View style={styles.heroIcon}>
            <Ionicons name="wallet-outline" size={28} color="#063B2B" />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={[styles.heroLabel, { color: ui.muted }]}>
              Hạn mức tháng này
            </Text>

            <Text style={[styles.heroAmount, { color: ui.text }]}>
              {formatMoney(amount)}
            </Text>

            <Text style={[styles.heroDesc, { color: ui.muted }]}>
              Cảnh báo khi đạt {budget.alertThreshold}% hạn mức
            </Text>
          </View>
        </View>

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
              value={amountText}
              onChangeText={(t) => setAmountText(t.replace(/[^\d]/g, ""))}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor={ui.muted}
              style={[styles.amountInput, { color: ui.text }]}
            />
          </View>

          <Text style={[styles.amountHint, { color: ui.muted }]}>
            {amount > 0
              ? `Tương đương ${formatMoney(amount)}`
              : "Nhập hạn mức bạn muốn kiểm soát trong tháng."}
          </Text>

          <Text style={[styles.label, { color: ui.text, marginTop: 16 }]}>
            Ngưỡng cảnh báo
          </Text>

          <View style={styles.thresholdGrid}>
            {THRESHOLDS.map((item) => {
              const active = budget.alertThreshold === item.value;

              return (
                <Pressable
                  key={item.value}
                  onPress={() =>
                    setBudget((p) => ({ ...p, alertThreshold: item.value }))
                  }
                  style={[
                    styles.thresholdChip,
                    {
                      backgroundColor: active
                        ? "rgba(78,236,165,0.24)"
                        : ui.input,
                      borderColor: active ? GREEN : ui.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.thresholdText,
                      { color: active ? GREEN : ui.text },
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.hintBox, { backgroundColor: `${GREEN}14` }]}>
            <Ionicons name="notifications-outline" size={16} color={GREEN} />
            <Text style={[styles.hintText, { color: ui.muted }]}>
              {thresholdMeta.hint}
            </Text>
          </View>

          <Text style={[styles.label, { color: ui.text, marginTop: 16 }]}>
            Kênh thông báo
          </Text>

          <NotifyRow
            icon="notifications-outline"
            title="Thông báo trong ứng dụng"
            desc="Hiển thị cảnh báo khi chi tiêu đạt ngưỡng."
            value={budget.notifyInApp}
            onValueChange={(v) => setBudget((p) => ({ ...p, notifyInApp: v }))}
            ui={ui}
            isDark={isDark}
          />

          <NotifyRow
            icon="mail-outline"
            title="Cảnh báo qua email"
            desc="Gửi email khi vượt hoặc chạm ngưỡng ngân sách."
            value={budget.notifyEmail}
            onValueChange={(v) => setBudget((p) => ({ ...p, notifyEmail: v }))}
            ui={ui}
            isDark={isDark}
          />

          <View style={styles.actionRow}>
            <Pressable
              onPress={() => navigation.goBack()}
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
                Hủy
              </Text>
            </Pressable>

            <Pressable
              disabled={saving || !amount}
              onPress={onSave}
              style={[
                styles.primaryBtn,
                {
                  backgroundColor: GREEN,
                  opacity: saving || !amount ? 0.6 : 1,
                },
              ]}
            >
              {saving ? (
                <ActivityIndicator color="#063B2B" />
              ) : (
                <>
                  <Ionicons name="save-outline" size={18} color="#063B2B" />
                  <Text style={styles.primaryText}>Lưu ngân sách</Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function NotifyRow({
  icon,
  title,
  desc,
  value,
  onValueChange,
  ui,
  isDark,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  title: string;
  desc: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
  ui: Palette;
  isDark: boolean;
}) {
  return (
    <View
      style={[
        styles.notifyRow,
        { backgroundColor: ui.input, borderColor: ui.border },
      ]}
    >
      <View style={[styles.notifyIcon, { backgroundColor: `${GREEN}18` }]}>
        <Ionicons name={icon} size={17} color={GREEN} />
      </View>

      <View style={{ flex: 1 }}>
        <Text style={[styles.notifyTitle, { color: ui.text }]}>{title}</Text>
        <Text style={[styles.notifyDesc, { color: ui.muted }]}>{desc}</Text>
      </View>

      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{
          false: isDark ? "rgba(51,65,85,0.9)" : "rgba(148,163,184,0.35)",
          true: "rgba(78,236,165,0.48)",
        }}
        thumbColor={value ? GREEN : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 28,
  },
  loadingScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    marginTop: 10,
    fontFamily: "Faustina_500Medium",
    fontSize: 13,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  h1: {
    fontFamily: "Faustina_700Bold",
    fontSize: 24,
    letterSpacing: -0.4,
  },
  h2: {
    marginTop: 3,
    fontFamily: "Faustina_400Regular",
    fontSize: 13,
    lineHeight: 18,
  },
  heroCard: {
    marginTop: 16,
    borderRadius: 26,
    borderWidth: 1,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  heroIcon: {
    width: 60,
    height: 60,
    borderRadius: 23,
    backgroundColor: GREEN,
    alignItems: "center",
    justifyContent: "center",
  },
  heroLabel: {
    fontFamily: "Faustina_500Medium",
    fontSize: 12.5,
  },
  heroAmount: {
    marginTop: 3,
    fontFamily: "Faustina_700Bold",
    fontSize: 27,
    letterSpacing: -0.5,
  },
  heroDesc: {
    marginTop: 4,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
  },
  card: {
    marginTop: 14,
    borderRadius: 24,
    borderWidth: 1,
    padding: 15,
  },
  sectionTitle: {
    fontFamily: "Faustina_700Bold",
    fontSize: 15,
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
    fontSize: 22,
  },
  amountHint: {
    marginTop: 7,
    fontFamily: "Faustina_400Regular",
    fontSize: 12,
  },
  thresholdGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  thresholdChip: {
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  thresholdText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13,
  },
  hintBox: {
    marginTop: 13,
    borderRadius: 16,
    padding: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  hintText: {
    flex: 1,
    fontFamily: "Faustina_400Regular",
    fontSize: 12,
    lineHeight: 17,
  },
  notifyRow: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  notifyIcon: {
    width: 36,
    height: 36,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  notifyTitle: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13,
  },
  notifyDesc: {
    marginTop: 2,
    fontFamily: "Faustina_400Regular",
    fontSize: 11.5,
    lineHeight: 16,
  },
  actionRow: {
    marginTop: 10,
    flexDirection: "row",
    gap: 12,
  },
  secondaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 23,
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
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 7,
  },
  primaryText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13.5,
    color: "#063B2B",
  },
  shadow: {
    shadowColor: "#0F172A",
    shadowOpacity: 0.09,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  darkShadow: {
    shadowColor: "#000",
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
});
