// src/screens/SettingsScreen.tsx
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as SecureStore from "expo-secure-store";
import Toast from "react-native-toast-message";
import { useFocusEffect } from "@react-navigation/native";

import { useTheme } from "../theme/ThemeContext";
import { TOKEN_KEY } from "../services/api";
import { fetchMe, Me } from "../services/profile";
import {
  fetchMySettings,
  updateMySettings,
  Settings,
} from "../services/settings";

const GREEN = "#4EECA5";
const RED = "#EF4444";
const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || "";

type Ui = ReturnType<typeof getPalette>;

function getPalette(isDark: boolean) {
  return isDark
    ? {
        bg: "#020617",
        card: "rgba(15,23,42,0.96)",
        input: "rgba(30,41,59,0.92)",
        text: "rgba(248,250,252,0.98)",
        muted: "rgba(148,163,184,0.86)",
        border: "rgba(148,163,184,0.25)",
        subtle: "rgba(148,163,184,0.55)",
      }
    : {
        bg: "#F3F6F5",
        card: "#FFFFFF",
        input: "#EEF3F1",
        text: "#0F172A",
        muted: "rgba(15,23,42,0.58)",
        border: "rgba(15,23,42,0.08)",
        subtle: "rgba(15,23,42,0.36)",
      };
}

const pickName = (me?: any) =>
  me?.user_name || me?.fullName || me?.name || "BudgetF User";
const pickEmail = (me?: any) => me?.email || "";
const pickPhone = (me?: any) => me?.phone || me?.phoneNumber || "";
const pickBio = (me?: any) =>
  me?.bio || "Quản lý tài chính thông minh hơn mỗi ngày.";
const pickAvatar = (me?: any) =>
  me?.avatar_url ?? me?.avatarUrl ?? me?.avatar ?? "";

function normalizeAvatarUri(uri?: string) {
  if (!uri) return "";
  if (uri.startsWith("http://") || uri.startsWith("https://")) return uri;
  if (uri.startsWith("/")) return `${API_BASE_URL}${uri}`;
  return uri;
}

function initials(name?: string) {
  const s = String(name || "BF").trim();
  return (
    s
      .split(/\s+/)
      .slice(0, 2)
      .map((x) => x[0]?.toUpperCase())
      .join("") || "BF"
  );
}

export default function SettingsScreen({ navigation }: { navigation: any }) {
  const { mode, setMode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getPalette(isDark), [isDark]);
  const shadow = isDark ? styles.darkShadow : styles.shadow;

  const [loading, setLoading] = useState(true);
  const [me, setMe] = useState<Me | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [u, st] = await Promise.all([
        fetchMe().catch(() => null),
        fetchMySettings().catch(() => null),
      ]);
      setMe(u);
      if (st) setSettings(st);
      if (st?.darkMode != null) setMode(st.darkMode ? "dark" : "light");
    } catch {
      Toast.show({ type: "error", text1: "Không tải được cài đặt" });
    } finally {
      setLoading(false);
    }
  }, [setMode]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const saveSettings = async (patch: Partial<Settings>) => {
    if (typeof patch.darkMode === "boolean")
      setMode(patch.darkMode ? "dark" : "light");

    const next = {
      ...(settings ?? {
        darkMode: isDark,
        locale: "vi-VN",
        timezone: "Asia/Ho_Chi_Minh",
      }),
      ...patch,
    } as Settings;

    setSettings(next);

    try {
      const updated = await updateMySettings(patch);
      setSettings(updated);
    } catch {
      Toast.show({ type: "error", text1: "Không lưu được cài đặt" });
      load();
    }
  };

  const logout = async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY);

    const rootNav = navigation.getParent()?.getParent();
    if (rootNav) {
      rootNav.reset({ index: 0, routes: [{ name: "Auth" as never }] });
    } else {
      navigation.reset({ index: 0, routes: [{ name: "Auth" as never }] });
    }

    Toast.show({ type: "success", text1: "Đã đăng xuất" });
  };

  const confirmLogout = () => {
    Alert.alert("Đăng xuất?", "Bạn có chắc muốn đăng xuất khỏi BudgetF?", [
      { text: "Hủy", style: "cancel" },
      { text: "Đăng xuất", style: "destructive", onPress: logout },
    ]);
  };

  const userName = pickName(me);
  const email = pickEmail(me);
  const avatar = normalizeAvatarUri(pickAvatar(me));
  const darkMode = settings?.darkMode ?? isDark;
  const locale = settings?.locale ?? "vi-VN";

  return (
    <View style={[styles.root, { backgroundColor: ui.bg }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 56,
          paddingBottom: 92,
        }}
      >
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: ui.text }]}>Cài đặt</Text>
            <Text style={[styles.subtitle, { color: ui.muted }]}>
              Tài khoản, giao diện và bảo mật.
            </Text>
          </View>

          <Pressable
            onPress={() => navigation.navigate("UpdateProfile")}
            style={[styles.editBtn, { backgroundColor: GREEN }]}
          >
            <Ionicons name="create-outline" size={18} color="#063B2B" />
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={GREEN} />
            <Text style={[styles.loadingText, { color: ui.muted }]}>
              Đang tải cài đặt...
            </Text>
          </View>
        ) : (
          <>
            <LinearGradient
              colors={["#4EECA5", "#22C55E", "#0F766E"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.profileHero, shadow]}
            >
              <View style={styles.avatar}>
                {avatar ? (
                  <Image source={{ uri: avatar }} style={styles.avatarImg} />
                ) : (
                  <Text style={styles.avatarText}>{initials(userName)}</Text>
                )}
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.profileName} numberOfLines={1}>
                  {userName}
                </Text>
                <Text style={styles.profileEmail} numberOfLines={1}>
                  {email}
                </Text>
                <Text style={styles.profileBio} numberOfLines={2}>
                  {pickBio(me)}
                </Text>
              </View>
            </LinearGradient>

            <View style={styles.quickGrid}>
              <QuickTile
                icon="wallet-outline"
                label="Ngân sách"
                onPress={() => navigation.navigate("BudgetMonth")}
                ui={ui}
                shadow={shadow}
                color={GREEN}
              />
              <QuickTile
                icon="card-outline"
                label="Ví của tôi"
                onPress={() => navigation.navigate("WalletManager")}
                ui={ui}
                shadow={shadow}
                color="#38BDF8"
              />
              <QuickTile
                icon="person-outline"
                label="Hồ sơ"
                onPress={() => navigation.navigate("UpdateProfile")}
                ui={ui}
                shadow={shadow}
                color="#A78BFA"
              />
              <QuickTile
                icon="lock-closed-outline"
                label="Mật khẩu"
                onPress={() => navigation.navigate("ChangePassword")}
                ui={ui}
                shadow={shadow}
                color="#F59E0B"
              />
            </View>

            <Text style={[styles.sectionTitle, { color: ui.text }]}>
              Trải nghiệm
            </Text>

            <View
              style={[
                styles.card,
                { backgroundColor: ui.card, borderColor: ui.border },
                shadow,
              ]}
            >
              <SettingRow
                icon="moon-outline"
                title="Chế độ tối"
                desc="Đổi giao diện sáng/tối cho toàn bộ ứng dụng."
                value={darkMode}
                onValueChange={(v) => saveSettings({ darkMode: v })}
                ui={ui}
                isDark={isDark}
              />

              <Pressable
                onPress={() =>
                  saveSettings({
                    locale: locale === "vi-VN" ? "en-US" : "vi-VN",
                  } as any)
                }
                style={[styles.linkRow, { borderTopColor: ui.border }]}
              >
                <View
                  style={[
                    styles.settingIcon,
                    { backgroundColor: "rgba(78,236,165,0.16)" },
                  ]}
                >
                  <Ionicons name="language-outline" size={18} color={GREEN} />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowTitle, { color: ui.text }]}>
                    Ngôn ngữ
                  </Text>
                  <Text style={[styles.rowDesc, { color: ui.muted }]}>
                    {locale === "vi-VN" ? "Tiếng Việt" : "English"}
                  </Text>
                </View>

                <Ionicons name="chevron-forward" size={18} color={ui.muted} />
              </Pressable>
            </View>

            <Text style={[styles.sectionTitle, { color: ui.text }]}>
              Tài khoản
            </Text>

            <View
              style={[
                styles.card,
                { backgroundColor: ui.card, borderColor: ui.border },
                shadow,
              ]}
            >
              <MenuRow
                icon="shield-checkmark-outline"
                title="Quyền riêng tư"
                desc="Điều khoản và bảo mật tài khoản"
                onPress={() => navigation.navigate("Privacy")}
                ui={ui}
                color="#38BDF8"
              />
              <MenuRow
                icon="call-outline"
                title="Số điện thoại"
                desc={pickPhone(me) || "Chưa cập nhật"}
                onPress={() => navigation.navigate("UpdateProfile")}
                ui={ui}
                color={GREEN}
              />
              <MenuRow
                icon="trash-outline"
                title="Thùng rác giao dịch"
                desc="Xem và khôi phục giao dịch đã xóa"
                onPress={() =>
                  navigation.navigate(
                    "HomeTab" as never,
                    { screen: "TransactionTrash" } as never,
                  )
                }
                ui={ui}
                color="#F59E0B"
              />
            </View>

            <Pressable
              onPress={confirmLogout}
              style={[
                styles.logoutBtn,
                {
                  backgroundColor: "rgba(239,68,68,0.13)",
                  borderColor: "rgba(239,68,68,0.28)",
                },
              ]}
            >
              <MaterialCommunityIcons name="logout" size={20} color={RED} />
              <Text style={styles.logoutText}>Đăng xuất</Text>
            </Pressable>

            <Text style={[styles.version, { color: ui.muted }]}>
              BudgetF v1.0.0
            </Text>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function QuickTile({
  icon,
  label,
  onPress,
  ui,
  shadow,
  color,
}: {
  icon: any;
  label: string;
  onPress: () => void;
  ui: Ui;
  shadow: any;
  color: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.quickTile,
        { backgroundColor: ui.card, borderColor: ui.border },
        shadow,
      ]}
    >
      <View style={[styles.quickIcon, { backgroundColor: `${color}18` }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <Text style={[styles.quickLabel, { color: ui.text }]}>{label}</Text>
    </Pressable>
  );
}

function SettingRow({
  icon,
  title,
  desc,
  value,
  onValueChange,
  ui,
  isDark,
}: {
  icon: any;
  title: string;
  desc: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
  ui: Ui;
  isDark: boolean;
}) {
  return (
    <View style={styles.settingRow}>
      <View
        style={[
          styles.settingIcon,
          { backgroundColor: "rgba(78,236,165,0.16)" },
        ]}
      >
        <Ionicons name={icon} size={18} color={GREEN} />
      </View>

      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, { color: ui.text }]}>{title}</Text>
        <Text style={[styles.rowDesc, { color: ui.muted }]}>{desc}</Text>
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

function MenuRow({
  icon,
  title,
  desc,
  onPress,
  ui,
  color,
}: {
  icon: any;
  title: string;
  desc: string;
  onPress: () => void;
  ui: Ui;
  color: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.menuRow, { borderTopColor: ui.border }]}
    >
      <View style={[styles.settingIcon, { backgroundColor: `${color}18` }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>

      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, { color: ui.text }]}>{title}</Text>
        <Text style={[styles.rowDesc, { color: ui.muted }]} numberOfLines={1}>
          {desc}
        </Text>
      </View>

      <Ionicons name="chevron-forward" size={18} color={ui.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  title: { fontFamily: "Faustina_700Bold", fontSize: 29, letterSpacing: -0.7 },
  subtitle: {
    marginTop: 3,
    fontFamily: "Faustina_400Regular",
    fontSize: 13,
    lineHeight: 18,
  },
  editBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  loading: { minHeight: 420, alignItems: "center", justifyContent: "center" },
  loadingText: {
    marginTop: 10,
    fontFamily: "Faustina_500Medium",
    fontSize: 13,
  },
  profileHero: {
    marginTop: 18,
    borderRadius: 30,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 30,
    backgroundColor: "rgba(255,255,255,0.34)",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImg: { width: "100%", height: "100%" },
  avatarText: {
    fontFamily: "Faustina_700Bold",
    color: "#063B2B",
    fontSize: 24,
  },
  profileName: {
    fontFamily: "Faustina_700Bold",
    color: "#063B2B",
    fontSize: 21,
  },
  profileEmail: {
    marginTop: 3,
    fontFamily: "Faustina_600SemiBold",
    color: "rgba(6,59,43,0.72)",
    fontSize: 12.5,
  },
  profileBio: {
    marginTop: 8,
    fontFamily: "Faustina_400Regular",
    color: "rgba(6,59,43,0.76)",
    fontSize: 12.5,
    lineHeight: 17,
  },
  quickGrid: { marginTop: 14, flexDirection: "row", flexWrap: "wrap", gap: 12 },
  quickTile: { width: "47.9%", borderRadius: 24, borderWidth: 1, padding: 14 },
  quickIcon: {
    width: 40,
    height: 40,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  quickLabel: { marginTop: 12, fontFamily: "Faustina_700Bold", fontSize: 13.5 },
  sectionTitle: {
    marginTop: 20,
    marginBottom: 10,
    fontFamily: "Faustina_700Bold",
    fontSize: 18,
  },
  card: { borderRadius: 24, borderWidth: 1, overflow: "hidden" },
  settingRow: {
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  linkRow: {
    borderTopWidth: 1,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  menuRow: {
    borderTopWidth: 1,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  rowTitle: { fontFamily: "Faustina_700Bold", fontSize: 14 },
  rowDesc: {
    marginTop: 2,
    fontFamily: "Faustina_400Regular",
    fontSize: 12,
    lineHeight: 16,
  },
  logoutBtn: {
    marginTop: 18,
    height: 50,
    borderRadius: 25,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  logoutText: { fontFamily: "Faustina_700Bold", color: RED, fontSize: 14 },
  version: {
    marginTop: 18,
    textAlign: "center",
    fontFamily: "Faustina_500Medium",
    fontSize: 12,
  },
  shadow: {
    shadowColor: "#0F172A",
    shadowOpacity: 0.09,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 9 },
    elevation: 3,
  },
  darkShadow: {
    shadowColor: "#000",
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
});
