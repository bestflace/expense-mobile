import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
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
import * as ImagePicker from "expo-image-picker";
import * as SecureStore from "expo-secure-store";
import Toast from "react-native-toast-message";

import { uploadMyAvatar } from "../services/settings";
import { updateProfile } from "../services/auth";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || "";
const GREEN = "#4EECA5";
const RED = "#EF4444";

export const SETUP_PROFILE_DONE_KEY = "setup_profile_done";

type Props = {
  navigation: any;
  route: { params?: { fullName?: string; email?: string } };
};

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

function normalizeAvatarUri(uri?: string | null) {
  if (!uri) return "";
  if (uri.startsWith("http://") || uri.startsWith("https://")) return uri;
  if (uri.startsWith("/")) return `${API_BASE_URL}${uri}`;
  return uri;
}

function isLocalFileUri(uri: string) {
  return uri.startsWith("file://") || uri.startsWith("content://");
}

function getInitial(name?: string, email?: string) {
  const src = name?.trim() || email?.trim() || "U";
  return src[0]?.toUpperCase() || "U";
}

export default function SetupProfileScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === "dark";
  const ui = useMemo(() => getPalette(isDark), [isDark]);
  const shadow = isDark ? styles.darkShadow : styles.shadow;

  const preFullName = route?.params?.fullName ?? "";
  const preEmail = route?.params?.email ?? "";

  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);

  const initial = getInitial(preFullName, preEmail);

  const pickAvatar = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!perm.granted) {
      Alert.alert(
        "Cần quyền truy cập ảnh",
        "Bạn hãy cho phép để chọn ảnh đại diện.",
      );
      return;
    }

    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.9,
    });

    if (!res.canceled) {
      setAvatarUri(res.assets[0]?.uri ?? null);
    }
  };

  const goNext = async () => {
    await SecureStore.setItemAsync(SETUP_PROFILE_DONE_KEY, "1");

    navigation.reset({
      index: 0,
      routes: [{ name: "SetupBudget" }],
    });
  };

  const onComplete = async () => {
    try {
      setSaving(true);

      let avatarUrl: string | undefined = avatarUri ?? undefined;

      if (avatarUrl && isLocalFileUri(avatarUrl)) {
        const uploadedUser = await uploadMyAvatar(avatarUrl);
        avatarUrl = uploadedUser.avatar_url ?? undefined;
      }

      await updateProfile({
        fullName: preFullName || undefined,
        phone: phone.trim() || undefined,
        bio: bio.trim() || undefined,
        ...(avatarUrl ? { avatarUrl } : {}),
      });

      Toast.show({
        type: "success",
        text1: "Đã lưu hồ sơ",
      });

      await goNext();
    } catch (e: any) {
      Alert.alert(
        "Lỗi",
        e?.response?.data?.message ??
          "Không lưu được thông tin. Bạn có thể bấm Bỏ qua.",
      );
    } finally {
      setSaving(false);
    }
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

          <Pressable onPress={goNext}>
            <Text style={[styles.skipTop, { color: ui.muted }]}>Bỏ qua</Text>
          </Pressable>
        </View>

        <View style={styles.hero}>
          <Text style={[styles.kicker, { color: GREEN }]}>Bước 1/2</Text>
          <Text style={[styles.title, { color: ui.text }]}>
            Cá nhân hóa hồ sơ
          </Text>
          <Text style={[styles.subtitle, { color: ui.muted }]}>
            Thêm ảnh đại diện và vài thông tin cơ bản để trải nghiệm tài chính
            của bạn rõ ràng hơn.
          </Text>
        </View>

        <View
          style={[
            styles.profileCard,
            { backgroundColor: ui.card, borderColor: ui.border },
            shadow,
          ]}
        >
          <View style={styles.avatarWrap}>
            <Pressable
              onPress={pickAvatar}
              style={[
                styles.avatarCircle,
                {
                  backgroundColor: avatarUri
                    ? ui.input
                    : "rgba(78,236,165,0.16)",
                  borderColor: GREEN,
                },
              ]}
            >
              {avatarUri ? (
                <Image
                  source={{ uri: normalizeAvatarUri(avatarUri) }}
                  style={styles.avatarImg}
                />
              ) : (
                <Text style={styles.avatarInitial}>{initial}</Text>
              )}
            </Pressable>

            <Pressable onPress={pickAvatar} style={styles.cameraBtn}>
              <Ionicons name="camera-outline" size={16} color="#063B2B" />
            </Pressable>
          </View>

          <View style={{ flex: 1 }}>
            <Text style={[styles.profileName, { color: ui.text }]}>
              {preFullName || "Người dùng mới"}
            </Text>
            <Text style={[styles.profileEmail, { color: ui.muted }]}>
              {preEmail || "Email tài khoản"}
            </Text>

            <View style={styles.miniBadge}>
              <Ionicons name="sparkles-outline" size={13} color={GREEN} />
              <Text style={[styles.miniBadgeText, { color: GREEN }]}>
                Sẵn sàng thiết lập
              </Text>
            </View>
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
            Thông tin tài khoản
          </Text>

          <ReadonlyField
            label="Họ và tên"
            icon="person-outline"
            value={preFullName || "Tên tự động cập nhật từ form đăng ký"}
            ui={ui}
          />

          <ReadonlyField
            label="Email"
            icon="mail-outline"
            value={preEmail || "Email tự động cập nhật từ form đăng ký"}
            ui={ui}
          />

          <InputField
            label="Số điện thoại"
            icon="call-outline"
            value={phone}
            onChangeText={setPhone}
            placeholder="Nhập số điện thoại của bạn"
            keyboardType="phone-pad"
            ui={ui}
          />

          <Text style={[styles.label, { color: ui.text, marginTop: 14 }]}>
            Giới thiệu ngắn
          </Text>

          <View
            style={[
              styles.bioBox,
              { backgroundColor: ui.input, borderColor: ui.border },
            ]}
          >
            <TextInput
              value={bio}
              onChangeText={setBio}
              placeholder="Ví dụ: Mục tiêu của tôi là tiết kiệm đều mỗi tháng..."
              placeholderTextColor={ui.muted}
              multiline
              textAlignVertical="top"
              style={[styles.bioInput, { color: ui.text }]}
            />
          </View>

          <View style={[styles.tipBox, { backgroundColor: `${GREEN}14` }]}>
            <Ionicons
              name="information-circle-outline"
              size={16}
              color={GREEN}
            />
            <Text style={[styles.tipText, { color: ui.muted }]}>
              Bạn có thể chỉnh sửa hồ sơ sau trong phần Cài đặt.
            </Text>
          </View>

          <View style={styles.actionRow}>
            <Pressable
              onPress={goNext}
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
              disabled={saving}
              onPress={onComplete}
              style={[
                styles.primaryBtn,
                {
                  backgroundColor: GREEN,
                  opacity: saving ? 0.65 : 1,
                },
              ]}
            >
              {saving ? (
                <ActivityIndicator color="#063B2B" />
              ) : (
                <>
                  <Text style={styles.primaryText}>Tiếp tục</Text>
                  <Ionicons name="arrow-forward" size={18} color="#063B2B" />
                </>
              )}
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ReadonlyField({
  label,
  icon,
  value,
  ui,
}: {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  value: string;
  ui: Palette;
}) {
  return (
    <View style={{ marginTop: 14 }}>
      <Text style={[styles.label, { color: ui.text }]}>{label}</Text>

      <View
        style={[
          styles.inputBox,
          { backgroundColor: ui.input, borderColor: ui.border, opacity: 0.78 },
        ]}
      >
        <Ionicons name={icon} size={17} color={GREEN} />
        <Text
          style={[styles.readonlyText, { color: ui.muted }]}
          numberOfLines={1}
        >
          {value}
        </Text>
        <Ionicons name="lock-closed-outline" size={14} color={ui.subtle} />
      </View>
    </View>
  );
}

function InputField({
  label,
  icon,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  ui,
}: {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  keyboardType?: "default" | "phone-pad";
  ui: Palette;
}) {
  return (
    <View style={{ marginTop: 14 }}>
      <Text style={[styles.label, { color: ui.text }]}>{label}</Text>

      <View
        style={[
          styles.inputBox,
          { backgroundColor: ui.input, borderColor: ui.border },
        ]}
      >
        <Ionicons name={icon} size={17} color={GREEN} />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={ui.muted}
          keyboardType={keyboardType}
          style={[styles.input, { color: ui.text }]}
        />
      </View>
    </View>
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
  profileCard: {
    borderRadius: 28,
    borderWidth: 1,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 15,
  },
  avatarWrap: {
    position: "relative",
  },
  avatarCircle: {
    width: 78,
    height: 78,
    borderRadius: 30,
    borderWidth: 2,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImg: {
    width: "100%",
    height: "100%",
  },
  avatarInitial: {
    fontFamily: "Faustina_700Bold",
    fontSize: 30,
    color: GREEN,
  },
  cameraBtn: {
    position: "absolute",
    right: -3,
    bottom: -3,
    width: 31,
    height: 31,
    borderRadius: 16,
    backgroundColor: GREEN,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  profileName: {
    fontFamily: "Faustina_700Bold",
    fontSize: 20,
    letterSpacing: -0.4,
  },
  profileEmail: {
    marginTop: 4,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
  },
  miniBadge: {
    marginTop: 10,
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 5,
    backgroundColor: "rgba(78,236,165,0.16)",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  miniBadgeText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 11,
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
  readonlyText: {
    flex: 1,
    fontFamily: "Faustina_700Bold",
    fontSize: 13,
  },
  bioBox: {
    minHeight: 108,
    borderRadius: 19,
    borderWidth: 1,
    padding: 12,
  },
  bioInput: {
    minHeight: 82,
    fontFamily: "Faustina_500Medium",
    fontSize: 13,
    lineHeight: 19,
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
