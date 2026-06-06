import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import Toast from "react-native-toast-message";

import { fetchMe, Me, updateMyProfile } from "../services/profile";
import { uploadMyAvatar } from "../services/settings";
import { useTheme } from "../theme/ThemeContext";

const GREEN = "#4EECA5";
const RED = "#EF4444";
const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || "";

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

const pickName = (me?: Me) => me?.user_name ?? "";
const pickEmail = (me?: Me) => me?.email ?? "";
const pickPhone = (me?: Me) => me?.phone ?? "";
const pickBio = (me?: Me) => me?.bio ?? "";
const pickAvatar = (me?: Me) => me?.avatar_url ?? "";

function normalizeAvatarUri(uri?: string) {
  if (!uri) return "";
  if (uri.startsWith("http://") || uri.startsWith("https://")) return uri;
  if (uri.startsWith("/")) return `${API_BASE_URL}${uri}`;
  return uri;
}

function isLocalFileUri(uri: string) {
  return uri.startsWith("file://") || uri.startsWith("content://");
}

function getInitial(name?: string, email?: string) {
  const source = name?.trim() || email?.trim() || "U";
  return source[0]?.toUpperCase() || "U";
}

export default function ProfileScreen({ navigation }: any) {
  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getPalette(isDark), [isDark]);
  const shadow = isDark ? styles.darkShadow : styles.shadow;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [me, setMe] = useState<Me | null>(null);

  const [avatarUri, setAvatarUri] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);

      const m = await fetchMe();
      setMe(m);

      setAvatarUri(pickAvatar(m) || "");
      setFullName(pickName(m) || "");
      setEmail(pickEmail(m) || "");
      setPhone(pickPhone(m) || "");
      setBio(pickBio(m) || "");
    } catch (e: any) {
      Alert.alert(
        "Lỗi",
        e?.response?.data?.message ?? "Không tải được thông tin.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onPickAvatar = useCallback(async () => {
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
      setAvatarUri(res.assets?.[0]?.uri ?? "");
    }
  }, []);

  const onSave = useCallback(async () => {
    if (!fullName.trim()) {
      Alert.alert("Thiếu thông tin", "Họ và tên không được để trống.");
      return;
    }

    try {
      setSaving(true);

      let avatarUrlToSave: string | null = avatarUri ? avatarUri : null;

      if (avatarUrlToSave && isLocalFileUri(avatarUrlToSave)) {
        const uploadedUser = await uploadMyAvatar(avatarUrlToSave);
        avatarUrlToSave = uploadedUser.avatar_url ?? null;

        if (avatarUrlToSave) {
          setAvatarUri(avatarUrlToSave);
        }
      }

      const updated = await updateMyProfile({
        fullName: fullName.trim(),
        phoneNumber: phone,
        bio: bio.trim() ? bio.trim() : null,
        avatarUrl: avatarUrlToSave,
      });

      setMe(updated);

      Toast.show({
        type: "success",
        text1: "Đã lưu thay đổi",
      });

      navigation.goBack();
    } catch (e: any) {
      Alert.alert(
        "Lỗi",
        e?.response?.data?.message ?? "Không lưu được thay đổi.",
      );
    } finally {
      setSaving(false);
    }
  }, [avatarUri, bio, fullName, navigation, phone]);

  if (loading) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: ui.bg }]}>
        <View style={styles.loadingScreen}>
          <ActivityIndicator size="large" color={GREEN} />
          <Text style={[styles.loadingText, { color: ui.muted }]}>
            Đang tải hồ sơ...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const hasAvatar = !!avatarUri;
  const initial = getInitial(fullName, email);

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
            <Text style={[styles.h1, { color: ui.text }]}>Hồ sơ cá nhân</Text>
            <Text style={[styles.h2, { color: ui.muted }]}>
              Cập nhật ảnh đại diện và thông tin tài khoản.
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.profileHero,
            { backgroundColor: ui.card, borderColor: ui.border },
            shadow,
          ]}
        >
          <View style={styles.avatarWrap}>
            <View
              style={[
                styles.avatarCircle,
                {
                  backgroundColor: hasAvatar
                    ? ui.input
                    : "rgba(78,236,165,0.16)",
                  borderColor: GREEN,
                },
              ]}
            >
              {hasAvatar ? (
                <Image
                  source={{ uri: normalizeAvatarUri(avatarUri) }}
                  style={styles.avatarImg}
                />
              ) : (
                <Text style={styles.avatarInitial}>{initial}</Text>
              )}
            </View>

            <Pressable onPress={onPickAvatar} style={styles.cameraBtn}>
              <Ionicons name="camera-outline" size={16} color="#063B2B" />
            </Pressable>
          </View>

          <View style={{ flex: 1 }}>
            <Text
              style={[styles.profileName, { color: ui.text }]}
              numberOfLines={1}
            >
              {fullName || "Người dùng BudgetF"}
            </Text>

            <Text
              style={[styles.profileEmail, { color: ui.muted }]}
              numberOfLines={1}
            >
              {email || "Chưa có email"}
            </Text>

            <View style={styles.badgeRow}>
              <View
                style={[
                  styles.badge,
                  { backgroundColor: "rgba(78,236,165,0.16)" },
                ]}
              >
                <Ionicons
                  name="shield-checkmark-outline"
                  size={13}
                  color={GREEN}
                />
                <Text style={[styles.badgeText, { color: GREEN }]}>
                  Verified
                </Text>
              </View>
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
            Thông tin cơ bản
          </Text>

          <Field
            label="Họ và tên"
            icon="person-outline"
            value={fullName}
            onChangeText={setFullName}
            placeholder="Nhập họ và tên"
            ui={ui}
          />

          <Field
            label="Email"
            icon="mail-outline"
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            ui={ui}
            editable={false}
          />

          <Field
            label="Số điện thoại"
            icon="call-outline"
            value={phone}
            onChangeText={setPhone}
            placeholder="Nhập số điện thoại"
            ui={ui}
            keyboardType="phone-pad"
          />

          <Text style={[styles.label, { color: ui.text, marginTop: 14 }]}>
            Tiểu sử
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
              placeholder="Viết vài dòng giới thiệu bản thân..."
              placeholderTextColor={ui.muted}
              multiline
              textAlignVertical="top"
              style={[styles.bioInput, { color: ui.text }]}
            />
          </View>

          <View style={[styles.hintBox, { backgroundColor: `${GREEN}14` }]}>
            <Ionicons
              name="information-circle-outline"
              size={16}
              color={GREEN}
            />
            <Text style={[styles.hintText, { color: ui.muted }]}>
              Email được dùng để đăng nhập nên không chỉnh sửa trực tiếp tại
              đây.
            </Text>
          </View>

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
              disabled={saving}
              onPress={onSave}
              style={[
                styles.primaryBtn,
                { backgroundColor: GREEN, opacity: saving ? 0.65 : 1 },
              ]}
            >
              {saving ? (
                <ActivityIndicator color="#063B2B" />
              ) : (
                <>
                  <Ionicons name="save-outline" size={18} color="#063B2B" />
                  <Text style={styles.primaryText}>Lưu hồ sơ</Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({
  label,
  icon,
  value,
  onChangeText,
  placeholder,
  ui,
  editable = true,
  keyboardType,
}: {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  ui: Palette;
  editable?: boolean;
  keyboardType?: "default" | "phone-pad" | "email-address";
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
            opacity: editable ? 1 : 0.72,
          },
        ]}
      >
        <Ionicons name={icon} size={17} color={GREEN} />

        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={ui.muted}
          editable={editable}
          keyboardType={keyboardType}
          style={[styles.input, { color: ui.text }]}
        />

        {!editable && (
          <Ionicons name="lock-closed-outline" size={14} color={ui.subtle} />
        )}
      </View>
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
  profileHero: {
    marginTop: 16,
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
    width: 76,
    height: 76,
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
    fontSize: 28,
    color: GREEN,
  },
  cameraBtn: {
    position: "absolute",
    right: -3,
    bottom: -3,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: GREEN,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  profileName: {
    fontFamily: "Faustina_700Bold",
    fontSize: 20,
    letterSpacing: -0.3,
  },
  profileEmail: {
    marginTop: 4,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
  },
  badgeRow: {
    marginTop: 10,
    flexDirection: "row",
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 5,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  badgeText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 11,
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
  bioBox: {
    minHeight: 110,
    borderRadius: 19,
    borderWidth: 1,
    padding: 12,
  },
  bioInput: {
    minHeight: 84,
    fontFamily: "Faustina_500Medium",
    fontSize: 13,
    lineHeight: 19,
  },
  hintBox: {
    marginTop: 15,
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
