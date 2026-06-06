import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import Toast from "react-native-toast-message";
import { NativeStackScreenProps } from "@react-navigation/native-stack";

import { AuthStackParamList } from "../../app/AuthNavigator";
import { forgotResetPassword } from "../../services/auth";
import { useTheme } from "../../theme/ThemeContext";

const GREEN = "#4EECA5";
const RED = "#EF4444";

const schema = z
  .object({
    code: z.string().min(4, "Mã xác nhận tối thiểu 4 ký tự"),
    newPassword: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự"),
    confirmNewPassword: z.string().min(6, "Vui lòng xác nhận mật khẩu"),
  })
  .refine((v) => v.newPassword === v.confirmNewPassword, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirmNewPassword"],
  });

type FormData = z.infer<typeof schema>;

type Palette = {
  bg: string;
  card: string;
  input: string;
  text: string;
  muted: string;
  border: string;
  danger: string;
};

function getPalette(isDark: boolean): Palette {
  return isDark
    ? {
        bg: "#020617",
        card: "rgba(15,23,42,0.96)",
        input: "rgba(30,41,59,0.92)",
        text: "rgba(248,250,252,0.98)",
        muted: "rgba(148,163,184,0.86)",
        border: "rgba(148,163,184,0.25)",
        danger: "#F97373",
      }
    : {
        bg: "#F3F6F5",
        card: "#FFFFFF",
        input: "#EEF3F1",
        text: "#0F172A",
        muted: "rgba(15,23,42,0.58)",
        border: "rgba(15,23,42,0.08)",
        danger: RED,
      };
}

export default function ForgotResetScreen({
  navigation,
  route,
}: NativeStackScreenProps<AuthStackParamList, "ForgotReset">) {
  const { email } = route.params;

  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getPalette(isDark), [isDark]);
  const shadow = isDark ? styles.darkShadow : styles.shadow;

  const [apiError, setApiError] = useState<string | undefined>();
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const {
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { code: "", newPassword: "", confirmNewPassword: "" },
  });

  const newPassword = watch("newPassword");
  const confirmNewPassword = watch("confirmNewPassword");

  const strength = [
    newPassword.length >= 6,
    /\d/.test(newPassword),
    /[A-Za-z]/.test(newPassword),
    newPassword === confirmNewPassword && confirmNewPassword.length > 0,
  ].filter(Boolean).length;

  const onSubmit = handleSubmit(async (data) => {
    setApiError(undefined);

    try {
      await forgotResetPassword({
        email,
        code: data.code,
        newPassword: data.newPassword,
      });

      Toast.show({ type: "success", text1: "Đặt lại mật khẩu thành công" });
      navigation.replace("Login");
    } catch (e: any) {
      const msg =
        e?.response?.data?.message ??
        "Không đặt lại được mật khẩu. Vui lòng thử lại.";
      setApiError(msg);
      Toast.show({ type: "error", text1: msg });
    }
  });

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: ui.bg }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={
            isDark
              ? ["rgba(78,236,165,0.28)", "rgba(34,197,94,0.10)", "transparent"]
              : ["rgba(78,236,165,0.38)", "rgba(34,197,94,0.14)", "transparent"]
          }
          style={styles.glow}
        />

        <View style={styles.topRow}>
          <Pressable
            onPress={() => navigation.goBack()}
            style={[
              styles.backBtn,
              { backgroundColor: ui.card, borderColor: ui.border },
              shadow,
            ]}
          >
            <Ionicons name="chevron-back" size={23} color={ui.text} />
          </Pressable>
        </View>

        <View style={styles.hero}>
          <LinearGradient
            colors={["#4EECA5", "#22C55E", "#0F766E"]}
            style={styles.logoGradient}
          >
            <Ionicons name="refresh-circle-outline" size={34} color="#063B2B" />
          </LinearGradient>

          <Text style={[styles.title, { color: ui.text }]}>
            Đặt lại mật khẩu
          </Text>
          <Text style={[styles.subtitle, { color: ui.muted }]}>
            Nhập mã xác nhận đã gửi đến email và tạo mật khẩu mới cho tài khoản.
          </Text>
        </View>

        <View
          style={[
            styles.emailCard,
            {
              backgroundColor: "rgba(78,236,165,0.14)",
              borderColor: "rgba(78,236,165,0.34)",
            },
          ]}
        >
          <Ionicons name="mail-outline" size={17} color={GREEN} />
          <Text
            style={[styles.emailText, { color: ui.text }]}
            numberOfLines={1}
          >
            {email}
          </Text>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: ui.card, borderColor: ui.border },
            shadow,
          ]}
        >
          <Field
            label="Mã xác nhận"
            icon="keypad-outline"
            value={watch("code")}
            onChangeText={(t) => setValue("code", t, { shouldValidate: true })}
            placeholder="Nhập mã xác nhận"
            error={errors.code?.message}
            ui={ui}
          />

          <Field
            label="Mật khẩu mới"
            icon="lock-closed-outline"
            value={newPassword}
            onChangeText={(t) =>
              setValue("newPassword", t, { shouldValidate: true })
            }
            placeholder="Tối thiểu 6 ký tự"
            secureTextEntry={!showNew}
            rightIcon={showNew ? "eye-off-outline" : "eye-outline"}
            onRightPress={() => setShowNew((v) => !v)}
            error={errors.newPassword?.message}
            ui={ui}
          />

          <Field
            label="Xác nhận mật khẩu"
            icon="shield-checkmark-outline"
            value={confirmNewPassword}
            onChangeText={(t) =>
              setValue("confirmNewPassword", t, { shouldValidate: true })
            }
            placeholder="Nhập lại mật khẩu mới"
            secureTextEntry={!showConfirm}
            rightIcon={showConfirm ? "eye-off-outline" : "eye-outline"}
            onRightPress={() => setShowConfirm((v) => !v)}
            error={errors.confirmNewPassword?.message}
            ui={ui}
          />

          <View style={styles.strengthBlock}>
            <View style={styles.strengthTop}>
              <Text style={[styles.strengthLabel, { color: ui.text }]}>
                Độ an toàn mật khẩu
              </Text>
              <Text style={styles.strengthValue}>{strength}/4</Text>
            </View>

            <View style={[styles.track, { backgroundColor: ui.input }]}>
              <View
                style={[
                  styles.progress,
                  {
                    width: `${(strength / 4) * 100}%` as any,
                    backgroundColor: strength >= 3 ? GREEN : "#F59E0B",
                  },
                ]}
              />
            </View>
          </View>

          {apiError ? (
            <View
              style={[
                styles.errorBox,
                { backgroundColor: "rgba(239,68,68,0.12)" },
              ]}
            >
              <Ionicons
                name="alert-circle-outline"
                size={16}
                color={ui.danger}
              />
              <Text style={[styles.errorText, { color: ui.danger }]}>
                {apiError}
              </Text>
            </View>
          ) : null}

          <Pressable
            disabled={isSubmitting}
            onPress={onSubmit}
            style={[
              styles.primaryBtn,
              { backgroundColor: GREEN, opacity: isSubmitting ? 0.65 : 1 },
            ]}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#063B2B" />
            ) : (
              <>
                <Text style={styles.primaryText}>Xác nhận đổi mật khẩu</Text>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={18}
                  color="#063B2B"
                />
              </>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({
  label,
  icon,
  value,
  onChangeText,
  placeholder,
  error,
  ui,
  rightIcon,
  onRightPress,
  secureTextEntry,
}: {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  error?: string;
  ui: Palette;
  rightIcon?: React.ComponentProps<typeof Ionicons>["name"];
  onRightPress?: () => void;
  secureTextEntry?: boolean;
}) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={[styles.label, { color: ui.text }]}>{label}</Text>
      <View
        style={[
          styles.inputBox,
          {
            backgroundColor: ui.input,
            borderColor: error ? ui.danger : ui.border,
          },
        ]}
      >
        <Ionicons name={icon} size={17} color={error ? ui.danger : GREEN} />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={ui.muted}
          secureTextEntry={secureTextEntry}
          style={[styles.input, { color: ui.text }]}
        />
        {rightIcon && (
          <Pressable onPress={onRightPress} hitSlop={10}>
            <Ionicons name={rightIcon} size={18} color={ui.muted} />
          </Pressable>
        )}
      </View>
      {!!error && (
        <Text style={[styles.fieldError, { color: ui.danger }]}>{error}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: {
    flexGrow: 1,
    paddingHorizontal: 18,
    paddingTop: 54,
    paddingBottom: 28,
  },
  glow: {
    position: "absolute",
    top: -120,
    left: -80,
    right: -80,
    height: 330,
    borderBottomLeftRadius: 180,
    borderBottomRightRadius: 180,
  },
  topRow: {
    flexDirection: "row",
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  hero: {
    alignItems: "center",
    marginTop: 34,
    marginBottom: 16,
  },
  logoGradient: {
    width: 78,
    height: 78,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    marginTop: 18,
    fontFamily: "Faustina_700Bold",
    fontSize: 30,
    textAlign: "center",
    letterSpacing: -0.7,
  },
  subtitle: {
    marginTop: 8,
    maxWidth: 320,
    fontFamily: "Faustina_400Regular",
    fontSize: 13.5,
    lineHeight: 19,
    textAlign: "center",
  },
  emailCard: {
    height: 43,
    borderRadius: 21.5,
    borderWidth: 1,
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  emailText: {
    flex: 1,
    fontFamily: "Faustina_700Bold",
    fontSize: 12.5,
  },
  card: {
    borderRadius: 28,
    borderWidth: 1,
    padding: 17,
  },
  fieldWrap: {
    marginBottom: 12,
  },
  label: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13,
    marginBottom: 8,
  },
  inputBox: {
    height: 50,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  input: {
    flex: 1,
    fontFamily: "Faustina_700Bold",
    fontSize: 13.5,
  },
  fieldError: {
    marginTop: 6,
    fontFamily: "Faustina_500Medium",
    fontSize: 11.5,
  },
  strengthBlock: {
    marginTop: 2,
    marginBottom: 14,
  },
  strengthTop: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  strengthLabel: {
    fontFamily: "Faustina_700Bold",
    fontSize: 12.5,
  },
  strengthValue: {
    fontFamily: "Faustina_700Bold",
    fontSize: 12.5,
    color: GREEN,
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
  errorBox: {
    marginBottom: 13,
    borderRadius: 16,
    padding: 10,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  errorText: {
    flex: 1,
    fontFamily: "Faustina_500Medium",
    fontSize: 12,
    lineHeight: 16,
  },
  primaryBtn: {
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  primaryText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 15,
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
