import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  DimensionValue,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Toast from "react-native-toast-message";

import { changePassword } from "../services/auth";
import { useTheme } from "../theme/ThemeContext";

type Props = { navigation: any };

const GREEN = "#4EECA5";
const RED = "#EF4444";

type Palette = {
  bg: string;
  card: string;
  input: string;
  text: string;
  muted: string;
  subtle: string;
  border: string;
  danger: string;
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
  };
}

function PasswordField({
  label,
  value,
  onChangeText,
  placeholder,
  visible,
  onToggle,
  ui,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  visible: boolean;
  onToggle: () => void;
  ui: Palette;
}) {
  return (
    <View style={{ marginTop: 14 }}>
      <Text style={[styles.label, { color: ui.text }]}>{label}</Text>

      <View
        style={[
          styles.inputBox,
          {
            backgroundColor: ui.input,
            borderColor: ui.border,
          },
        ]}
      >
        <Ionicons name="lock-closed-outline" size={17} color={GREEN} />

        <TextInput
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={!visible}
          placeholder={placeholder}
          placeholderTextColor={ui.muted}
          style={[styles.input, { color: ui.text }]}
        />

        <Pressable onPress={onToggle} hitSlop={10}>
          <Ionicons
            name={visible ? "eye-off-outline" : "eye-outline"}
            size={18}
            color={ui.muted}
          />
        </Pressable>
      </View>
    </View>
  );
}

function RuleRow({ ok, text, ui }: { ok: boolean; text: string; ui: Palette }) {
  return (
    <View
      style={[
        styles.ruleRow,
        {
          backgroundColor: ok ? "rgba(78,236,165,0.14)" : ui.input,
          borderColor: ok ? "rgba(78,236,165,0.32)" : ui.border,
        },
      ]}
    >
      <View
        style={[
          styles.ruleIcon,
          {
            backgroundColor: ok ? GREEN : "rgba(148,163,184,0.18)",
          },
        ]}
      >
        <Ionicons
          name={ok ? "checkmark" : "ellipse-outline"}
          size={13}
          color={ok ? "#063B2B" : ui.muted}
        />
      </View>

      <Text style={[styles.ruleText, { color: ok ? ui.text : ui.muted }]}>
        {text}
      </Text>
    </View>
  );
}

export default function ChangePasswordScreen({ navigation }: Props) {
  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getPalette(isDark), [isDark]);
  const shadow = isDark ? styles.darkShadow : styles.shadow;

  const [submitting, setSubmitting] = useState(false);

  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const rules = useMemo(() => {
    const lenOk = newPw.length >= 6;
    const numOk = /\d/.test(newPw);
    const matchOk = newPw.length > 0 && newPw === confirmPw;
    return { lenOk, numOk, matchOk, allOk: lenOk && numOk && matchOk };
  }, [newPw, confirmPw]);

  const strength = [rules.lenOk, rules.numOk, rules.matchOk].filter(
    Boolean,
  ).length;
  const strengthPercent = `${(strength / 3) * 100}%` as DimensionValue;

  const onSubmit = useCallback(async () => {
    if (!currentPw.trim()) {
      Toast.show({ type: "error", text1: "Vui lòng nhập mật khẩu hiện tại" });
      return;
    }

    if (!rules.allOk) {
      Toast.show({ type: "error", text1: "Mật khẩu mới chưa hợp lệ" });
      return;
    }

    try {
      setSubmitting(true);
      await changePassword({ currentPassword: currentPw, newPassword: newPw });

      Toast.show({ type: "success", text1: "Đổi mật khẩu thành công" });
      navigation.goBack();
    } catch (e: any) {
      Toast.show({
        type: "error",
        text1: e?.response?.data?.message ?? "Không đổi được mật khẩu",
      });
    } finally {
      setSubmitting(false);
    }
  }, [currentPw, navigation, newPw, rules.allOk]);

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
            <Text style={[styles.h1, { color: ui.text }]}>Đổi mật khẩu</Text>
            <Text style={[styles.h2, { color: ui.muted }]}>
              Bảo vệ tài khoản bằng mật khẩu mạnh hơn.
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
            <Ionicons
              name="shield-checkmark-outline"
              size={28}
              color="#063B2B"
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={[styles.heroLabel, { color: ui.muted }]}>
              Bảo mật tài khoản
            </Text>

            <Text style={[styles.heroTitle, { color: ui.text }]}>
              Cập nhật mật khẩu
            </Text>

            <Text style={[styles.heroDesc, { color: ui.muted }]}>
              Mật khẩu mới nên đủ dài, có số và không trùng mật khẩu cũ.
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
            Thông tin mật khẩu
          </Text>

          <PasswordField
            label="Mật khẩu hiện tại"
            value={currentPw}
            onChangeText={setCurrentPw}
            placeholder="Nhập mật khẩu hiện tại"
            visible={showCurrent}
            onToggle={() => setShowCurrent((v) => !v)}
            ui={ui}
          />

          <PasswordField
            label="Mật khẩu mới"
            value={newPw}
            onChangeText={setNewPw}
            placeholder="Nhập mật khẩu mới"
            visible={showNew}
            onToggle={() => setShowNew((v) => !v)}
            ui={ui}
          />

          <PasswordField
            label="Xác nhận mật khẩu mới"
            value={confirmPw}
            onChangeText={setConfirmPw}
            placeholder="Nhập lại mật khẩu mới"
            visible={showConfirm}
            onToggle={() => setShowConfirm((v) => !v)}
            ui={ui}
          />

          <View style={styles.strengthBlock}>
            <View style={styles.strengthTop}>
              <Text style={[styles.strengthLabel, { color: ui.text }]}>
                Độ mạnh mật khẩu
              </Text>
              <Text style={[styles.strengthText, { color: GREEN }]}>
                {strength}/3
              </Text>
            </View>

            <View style={[styles.track, { backgroundColor: ui.input }]}>
              <View
                style={[
                  styles.progress,
                  {
                    width: strengthPercent,
                    backgroundColor: strength === 3 ? GREEN : "#F59E0B",
                  },
                ]}
              />
            </View>
          </View>

          <View style={styles.ruleGrid}>
            <RuleRow ok={rules.lenOk} text="Ít nhất 6 ký tự" ui={ui} />
            <RuleRow ok={rules.numOk} text="Có ít nhất 1 số" ui={ui} />
            <RuleRow ok={rules.matchOk} text="Mật khẩu khớp nhau" ui={ui} />
          </View>

          <View style={[styles.noteBox, { backgroundColor: `${GREEN}14` }]}>
            <Ionicons
              name="information-circle-outline"
              size={16}
              color={GREEN}
            />
            <Text style={[styles.noteText, { color: ui.muted }]}>
              Sau khi đổi mật khẩu thành công, hãy dùng mật khẩu mới cho lần
              đăng nhập sau.
            </Text>
          </View>

          <View style={styles.actionRow}>
            <Pressable
              onPress={() => navigation.goBack()}
              disabled={submitting}
              style={[
                styles.secondaryBtn,
                {
                  backgroundColor: ui.input,
                  borderColor: ui.border,
                  opacity: submitting ? 0.6 : 1,
                },
              ]}
            >
              <Text style={[styles.secondaryText, { color: ui.text }]}>
                Hủy
              </Text>
            </Pressable>

            <Pressable
              disabled={submitting || !rules.allOk}
              onPress={onSubmit}
              style={[
                styles.primaryBtn,
                {
                  backgroundColor: GREEN,
                  opacity: submitting || !rules.allOk ? 0.6 : 1,
                },
              ]}
            >
              {submitting ? (
                <ActivityIndicator color="#063B2B" />
              ) : (
                <>
                  <Ionicons name="save-outline" size={18} color="#063B2B" />
                  <Text style={styles.primaryText}>Lưu mật khẩu</Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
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
  heroTitle: {
    marginTop: 3,
    fontFamily: "Faustina_700Bold",
    fontSize: 20,
  },
  heroDesc: {
    marginTop: 4,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
    lineHeight: 17,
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
  },
  label: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13,
    marginBottom: 8,
  },
  inputBox: {
    height: 48,
    borderRadius: 19,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  input: {
    flex: 1,
    fontFamily: "Faustina_700Bold",
    fontSize: 13.5,
  },
  strengthBlock: {
    marginTop: 16,
  },
  strengthTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  strengthLabel: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13,
  },
  strengthText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 12.5,
  },
  track: {
    marginTop: 8,
    height: 8,
    borderRadius: 999,
    overflow: "hidden",
  },
  progress: {
    height: "100%",
    borderRadius: 999,
  },
  ruleGrid: {
    marginTop: 14,
    gap: 8,
  },
  ruleRow: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  ruleIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  ruleText: {
    flex: 1,
    fontFamily: "Faustina_600SemiBold",
    fontSize: 12.5,
  },
  noteBox: {
    marginTop: 15,
    borderRadius: 16,
    padding: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  noteText: {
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
