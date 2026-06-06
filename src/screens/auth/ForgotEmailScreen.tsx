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
import { forgotSendCode } from "../../services/auth";
import { useTheme } from "../../theme/ThemeContext";

const GREEN = "#4EECA5";
const RED = "#EF4444";

const schema = z.object({
  email: z.string().email("Email không hợp lệ"),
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

export default function ForgotEmailScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, "ForgotEmail">) {
  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getPalette(isDark), [isDark]);
  const shadow = isDark ? styles.darkShadow : styles.shadow;

  const [apiError, setApiError] = useState<string | undefined>();

  const {
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  const email = watch("email");

  const onSubmit = handleSubmit(async ({ email }) => {
    setApiError(undefined);

    try {
      await forgotSendCode(email);
      Toast.show({ type: "success", text1: "Đã gửi mã xác nhận" });
      navigation.navigate("ForgotReset", { email });
    } catch (e: any) {
      const msg =
        e?.response?.data?.message ??
        "Không gửi được mã. Nếu backend chưa bật email, vẫn chuyển sang bước nhập mã.";
      setApiError(msg);
      Toast.show({ type: "info", text1: "Chuyển sang bước đặt lại mật khẩu" });
      navigation.navigate("ForgotReset", { email });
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
            <Ionicons name="key-outline" size={31} color="#063B2B" />
          </LinearGradient>

          <Text style={[styles.title, { color: ui.text }]}>Quên mật khẩu?</Text>
          <Text style={[styles.subtitle, { color: ui.muted }]}>
            Nhập email đã đăng ký. Hệ thống sẽ gửi mã xác nhận để bạn đặt lại
            mật khẩu.
          </Text>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: ui.card, borderColor: ui.border },
            shadow,
          ]}
        >
          <Text style={[styles.label, { color: ui.text }]}>
            Email tài khoản
          </Text>

          <View
            style={[
              styles.inputBox,
              {
                backgroundColor: ui.input,
                borderColor: errors.email ? ui.danger : ui.border,
              },
            ]}
          >
            <Ionicons
              name="mail-outline"
              size={17}
              color={errors.email ? ui.danger : GREEN}
            />
            <TextInput
              value={email}
              onChangeText={(t) =>
                setValue("email", t, { shouldValidate: true })
              }
              placeholder="you@example.com"
              placeholderTextColor={ui.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              style={[styles.input, { color: ui.text }]}
            />
          </View>

          {!!errors.email?.message && (
            <Text style={[styles.fieldError, { color: ui.danger }]}>
              {errors.email.message}
            </Text>
          )}

          {apiError ? (
            <View
              style={[
                styles.infoBox,
                { backgroundColor: "rgba(78,236,165,0.13)" },
              ]}
            >
              <Ionicons
                name="information-circle-outline"
                size={16}
                color={GREEN}
              />
              <Text style={[styles.infoText, { color: ui.muted }]}>
                {apiError}
              </Text>
            </View>
          ) : (
            <View
              style={[
                styles.infoBox,
                { backgroundColor: "rgba(78,236,165,0.13)" },
              ]}
            >
              <Ionicons
                name="shield-checkmark-outline"
                size={16}
                color={GREEN}
              />
              <Text style={[styles.infoText, { color: ui.muted }]}>
                Mã xác nhận chỉ dùng một lần để bảo vệ tài khoản của bạn.
              </Text>
            </View>
          )}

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
                <Text style={styles.primaryText}>Gửi mã xác nhận</Text>
                <Ionicons name="send-outline" size={18} color="#063B2B" />
              </>
            )}
          </Pressable>

          <Pressable
            onPress={() => navigation.replace("Login")}
            style={styles.backLoginBtn}
          >
            <Text style={[styles.backLoginText, { color: ui.muted }]}>
              Nhớ mật khẩu rồi?{" "}
              <Text style={{ color: GREEN, fontFamily: "Faustina_700Bold" }}>
                Đăng nhập
              </Text>
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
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
    marginTop: 44,
    marginBottom: 24,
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
    fontSize: 31,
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
  card: {
    borderRadius: 28,
    borderWidth: 1,
    padding: 17,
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
  infoBox: {
    marginTop: 15,
    borderRadius: 16,
    padding: 11,
    flexDirection: "row",
    gap: 8,
  },
  infoText: {
    flex: 1,
    fontFamily: "Faustina_400Regular",
    fontSize: 12,
    lineHeight: 17,
  },
  primaryBtn: {
    marginTop: 18,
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
  backLoginBtn: {
    marginTop: 16,
    alignItems: "center",
  },
  backLoginText: {
    fontFamily: "Faustina_500Medium",
    fontSize: 13,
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
