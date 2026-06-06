import React, { useEffect, useMemo, useState } from "react";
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
import * as SecureStore from "expo-secure-store";
import Toast from "react-native-toast-message";
import { NativeStackScreenProps } from "@react-navigation/native-stack";

import { AuthStackParamList } from "../../app/AuthNavigator";
import { login } from "../../services/auth";
import { useTheme } from "../../theme/ThemeContext";

const GREEN = "#4EECA5";
const RED = "#EF4444";
const REMEMBER_KEY = "remember_email";

const schema = z.object({
  email: z.string().email("Email không hợp lệ"),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự"),
});

type FormData = z.infer<typeof schema>;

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
      };
}

export default function LoginScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, "Login">) {
  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getPalette(isDark), [isDark]);
  const shadow = isDark ? styles.darkShadow : styles.shadow;

  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState<string | undefined>();

  const {
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  const email = watch("email");
  const password = watch("password");

  useEffect(() => {
    (async () => {
      const saved = await SecureStore.getItemAsync(REMEMBER_KEY);
      if (saved) setValue("email", saved);
    })();
  }, [setValue]);

  const onSubmit = handleSubmit(async (data) => {
    setApiError(undefined);

    try {
      await login(data);

      if (remember) {
        await SecureStore.setItemAsync(REMEMBER_KEY, data.email);
      } else {
        await SecureStore.deleteItemAsync(REMEMBER_KEY);
      }

      Toast.show({ type: "success", text1: "Đăng nhập thành công" });
      (navigation.getParent() as any)?.replace("Main");
    } catch (e: any) {
      const msg =
        e?.response?.data?.message ?? "Đăng nhập thất bại. Vui lòng thử lại.";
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
            onPress={() => {
              if (navigation.canGoBack()) navigation.goBack();
            }}
            style={[
              styles.backBtn,
              { backgroundColor: ui.card, borderColor: ui.border },
              shadow,
            ]}
          >
            <Ionicons name="chevron-back" size={23} color={ui.text} />
          </Pressable>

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
        </View>

        <View style={styles.hero}>
          <View style={styles.logoBox}>
            <LinearGradient
              colors={["#4EECA5", "#22C55E", "#0F766E"]}
              style={styles.logoGradient}
            >
              <Ionicons
                name="shield-checkmark-outline"
                size={30}
                color="#063B2B"
              />
            </LinearGradient>
          </View>

          <Text style={[styles.title, { color: ui.text }]}>
            Chào mừng trở lại
          </Text>
          <Text style={[styles.subtitle, { color: ui.muted }]}>
            Đăng nhập để tiếp tục quản lý chi tiêu, ngân sách và tài chính nhóm.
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
            label="Email"
            icon="mail-outline"
            value={email}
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
            placeholder="Nhập mật khẩu"
            secureTextEntry={!showPassword}
            rightIcon={showPassword ? "eye-off-outline" : "eye-outline"}
            onRightPress={() => setShowPassword((v) => !v)}
            error={errors.password?.message}
            ui={ui}
          />

          <View style={styles.metaRow}>
            <Pressable
              onPress={() => setRemember((v) => !v)}
              style={styles.rememberRow}
            >
              <View
                style={[
                  styles.checkBox,
                  {
                    backgroundColor: remember ? GREEN : "transparent",
                    borderColor: remember ? GREEN : ui.border,
                  },
                ]}
              >
                {remember && (
                  <Ionicons name="checkmark" size={13} color="#063B2B" />
                )}
              </View>
              <Text style={[styles.metaText, { color: ui.muted }]}>
                Ghi nhớ email
              </Text>
            </Pressable>

            <Pressable onPress={() => navigation.navigate("ForgotEmail")}>
              <Text style={styles.linkText}>Quên mật khẩu?</Text>
            </Pressable>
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
                <Text style={styles.primaryText}>Đăng nhập</Text>
                <Ionicons name="arrow-forward" size={18} color="#063B2B" />
              </>
            )}
          </Pressable>

          <View style={styles.footerRow}>
            <Text style={[styles.footerText, { color: ui.muted }]}>
              Chưa có tài khoản?
            </Text>
            <Pressable onPress={() => navigation.navigate("Register")}>
              <Text style={styles.footerLink}> Đăng ký ngay</Text>
            </Pressable>
          </View>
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
  hero: {
    alignItems: "center",
    marginTop: 32,
    marginBottom: 22,
  },
  logoBox: {
    width: 76,
    height: 76,
    borderRadius: 29,
    overflow: "hidden",
    shadowColor: "#064E3B",
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  logoGradient: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    marginTop: 18,
    fontFamily: "Faustina_700Bold",
    fontSize: 31,
    textAlign: "center",
    letterSpacing: -0.7,
  },
  subtitle: {
    marginTop: 8,
    maxWidth: 310,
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
    marginBottom: 13,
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
  metaRow: {
    marginTop: 2,
    marginBottom: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rememberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  checkBox: {
    width: 19,
    height: 19,
    borderRadius: 7,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  metaText: {
    fontFamily: "Faustina_600SemiBold",
    fontSize: 12.5,
  },
  linkText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 12.5,
    color: GREEN,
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
  footerRow: {
    marginTop: 16,
    flexDirection: "row",
    justifyContent: "center",
  },
  footerText: {
    fontFamily: "Faustina_500Medium",
    fontSize: 13,
  },
  footerLink: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13,
    color: GREEN,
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
