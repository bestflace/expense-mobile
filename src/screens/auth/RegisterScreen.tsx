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
import { register } from "../../services/auth";
import { useTheme } from "../../theme/ThemeContext";

const GREEN = "#4EECA5";
const RED = "#EF4444";

const schema = z
  .object({
    name: z.string().min(2, "Họ và tên tối thiểu 2 ký tự"),
    email: z.string().email("Email không hợp lệ"),
    password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự"),
    confirm: z.string().min(6, "Vui lòng xác nhận mật khẩu"),
  })
  .refine((v) => v.password === v.confirm, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirm"],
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

export default function RegisterScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, "Register">) {
  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getPalette(isDark), [isDark]);
  const shadow = isDark ? styles.darkShadow : styles.shadow;

  const [apiError, setApiError] = useState<string | undefined>();
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const {
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", password: "", confirm: "" },
  });

  const password = watch("password");
  const confirm = watch("confirm");

  const strength = [
    password.length >= 6,
    /\d/.test(password),
    /[A-Za-z]/.test(password),
    password === confirm && confirm.length > 0,
  ].filter(Boolean).length;

  const onSubmit = handleSubmit(async (data) => {
    setApiError(undefined);

    try {
      const r = await register({
        fullName: data.name,
        email: data.email,
        password: data.password,
      });

      Toast.show({ type: "success", text1: "Đăng ký thành công" });

      const fullName = r.user?.fullName ?? data.name;
      const email = r.user?.email ?? data.email;

      navigation.replace("SetupProfile", { fullName, email });
    } catch (e: any) {
      const msg =
        e?.response?.data?.message ?? "Đăng ký thất bại. Vui lòng thử lại.";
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
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.container}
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

          <Pressable
            onPress={() => navigation.navigate("Login")}
            style={[
              styles.signInPill,
              { backgroundColor: ui.card, borderColor: ui.border },
              shadow,
            ]}
          >
            <Text style={[styles.signInText, { color: ui.text }]}>
              Đăng nhập
            </Text>
          </Pressable>
        </View>

        <View style={styles.hero}>
          <LinearGradient
            colors={["#4EECA5", "#22C55E", "#0F766E"]}
            style={styles.logoGradient}
          >
            <Ionicons name="person-add-outline" size={31} color="#063B2B" />
          </LinearGradient>

          <Text style={[styles.title, { color: ui.text }]}>
            Tạo tài khoản mới
          </Text>
          <Text style={[styles.subtitle, { color: ui.muted }]}>
            Bắt đầu hành trình quản lý tài chính cá nhân và nhóm thông minh hơn.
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
            label="Họ và tên"
            icon="person-outline"
            value={watch("name")}
            onChangeText={(t) => setValue("name", t, { shouldValidate: true })}
            placeholder="Nguyễn Chi Vi"
            error={errors.name?.message}
            ui={ui}
          />

          <Field
            label="Email"
            icon="mail-outline"
            value={watch("email")}
            onChangeText={(t) => setValue("email", t, { shouldValidate: true })}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.email?.message}
            ui={ui}
          />

          <Field
            label="Mật khẩu"
            icon="lock-closed-outline"
            value={password}
            onChangeText={(t) =>
              setValue("password", t, { shouldValidate: true })
            }
            placeholder="Tối thiểu 6 ký tự"
            secureTextEntry={!showPw}
            rightIcon={showPw ? "eye-off-outline" : "eye-outline"}
            onRightPress={() => setShowPw((v) => !v)}
            error={errors.password?.message}
            ui={ui}
          />

          <Field
            label="Xác nhận mật khẩu"
            icon="shield-checkmark-outline"
            value={confirm}
            onChangeText={(t) =>
              setValue("confirm", t, { shouldValidate: true })
            }
            placeholder="Nhập lại mật khẩu"
            secureTextEntry={!showConfirm}
            rightIcon={showConfirm ? "eye-off-outline" : "eye-outline"}
            onRightPress={() => setShowConfirm((v) => !v)}
            error={errors.confirm?.message}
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
                <Text style={styles.primaryText}>Tạo tài khoản</Text>
                <Ionicons name="arrow-forward" size={18} color="#063B2B" />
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
  keyboardType,
  autoCapitalize,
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
  keyboardType?: "default" | "email-address";
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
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
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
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
    alignItems: "center",
    justifyContent: "space-between",
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  signInPill: {
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    justifyContent: "center",
  },
  signInText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 12.5,
  },
  hero: {
    alignItems: "center",
    marginTop: 30,
    marginBottom: 20,
  },
  logoGradient: {
    width: 76,
    height: 76,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#064E3B",
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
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
    maxWidth: 315,
    fontFamily: "Faustina_400Regular",
    fontSize: 13.5,
    lineHeight: 19,
    textAlign: "center",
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
