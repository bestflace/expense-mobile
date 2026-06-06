import React, { useCallback, useMemo, useState } from "react";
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
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import {
  RouteProp,
  useFocusEffect,
  useNavigation,
  useRoute,
} from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

import type { GroupStackParamList } from "../../app/GroupStack";
import { useTheme } from "../../theme/ThemeContext";
import { getGroupDetail, updateGroup } from "../../services/groups";
import { uploadGroupAvatar } from "../../services/upload";
import {
  commonStyles,
  getErrMsg,
  getGroupUi,
  getShadow,
  GREEN,
} from "./groupUi";
import FinAvatar from "../../components/fintech/FinAvatar";

type Rt = RouteProp<GroupStackParamList, "EditGroup">;

export default function EditGroupScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<Rt>();
  const insets = useSafeAreaInsets();

  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getGroupUi(isDark), [isDark]);
  const shadow = getShadow(isDark);

  const { groupId } = route.params;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarLocalUri, setAvatarLocalUri] = useState<string | null>(null);
  const [removeExistingAvatar, setRemoveExistingAvatar] = useState(false);

  const currentAvatar = avatarLocalUri || avatarUrl;

  const load = useCallback(async () => {
    try {
      setLoading(true);

      const group = await getGroupDetail(groupId);

      setName(group.name || "");
      setDescription(group.description || "");
      setAvatarUrl(group.avatarUrl || null);
      setAvatarLocalUri(null);
      setRemoveExistingAvatar(false);
    } catch (e) {
      Toast.show({
        type: "error",
        text1: getErrMsg(e),
      });

      nav.goBack();
    } finally {
      setLoading(false);
    }
  }, [groupId, nav]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const pickAvatar = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        "Cần quyền truy cập ảnh",
        "Vui lòng cho phép ứng dụng truy cập thư viện ảnh để chọn ảnh nhóm.",
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (!result.canceled && result.assets?.[0]?.uri) {
      setAvatarLocalUri(result.assets[0].uri);
      setRemoveExistingAvatar(false);
    }
  };

  const removeAvatar = () => {
    setAvatarLocalUri(null);
    setAvatarUrl(null);
    setRemoveExistingAvatar(true);
  };

  const onSubmit = async () => {
    const cleanName = name.trim();

    if (!cleanName) {
      return Alert.alert("Thiếu thông tin", "Tên nhóm không được để trống");
    }

    try {
      setSaving(true);

      let nextAvatarUrl: string | null | undefined = undefined;

      if (avatarLocalUri) {
        nextAvatarUrl = await uploadGroupAvatar(avatarLocalUri);
      } else if (removeExistingAvatar) {
        nextAvatarUrl = null;
      }

      await updateGroup(groupId, {
        name: cleanName,
        description: description.trim() || null,
        avatarUrl: nextAvatarUrl,
      });

      Toast.show({
        type: "success",
        text1: "Đã cập nhật nhóm",
      });

      nav.goBack();
    } catch (e) {
      Toast.show({
        type: "error",
        text1: getErrMsg(e),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[commonStyles.root, { backgroundColor: ui.bg }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={{ height: insets.top, backgroundColor: ui.bg }} />

      <ScrollView
        style={commonStyles.page}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: 10,
          paddingBottom: insets.bottom + 28,
        }}
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => nav.goBack()} style={commonStyles.backBtn}>
            <Ionicons name="chevron-back" size={24} color={ui.text} />
          </Pressable>

          <View style={{ flex: 1 }}>
            <Text style={[commonStyles.h1, { color: ui.text }]}>
              Chỉnh sửa nhóm
            </Text>
            <Text style={[commonStyles.h2, { color: ui.muted }]}>
              Cập nhật thông tin hiển thị và ảnh đại diện của nhóm.
            </Text>
          </View>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={GREEN} />
            <Text style={[styles.loadingText, { color: ui.muted }]}>
              Đang tải thông tin nhóm...
            </Text>
          </View>
        ) : (
          <>
            <View
              style={[
                styles.previewCard,
                { backgroundColor: ui.card, borderColor: ui.border },
                shadow,
              ]}
            >
              <View style={styles.avatarPickerWrap}>
                <FinAvatar
                  uri={currentAvatar}
                  name={name || "Nhóm"}
                  size={66}
                  bg="rgba(78,236,165,0.16)"
                  textColor={GREEN}
                  borderColor={GREEN}
                />

                <Pressable
                  onPress={pickAvatar}
                  style={[styles.avatarEditBtn, { backgroundColor: GREEN }]}
                >
                  <Ionicons name="camera-outline" size={15} color="#063B2B" />
                </Pressable>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={[styles.previewEyebrow, { color: GREEN }]}>
                  GROUP PROFILE
                </Text>

                <Text
                  style={[styles.previewTitle, { color: ui.text }]}
                  numberOfLines={1}
                >
                  {name.trim() || "Tên nhóm"}
                </Text>

                <Text
                  style={[styles.previewDesc, { color: ui.muted }]}
                  numberOfLines={2}
                >
                  {description.trim() || "Mô tả nhóm sẽ hiển thị tại đây."}
                </Text>
              </View>
            </View>

            <View
              style={[
                commonStyles.card,
                { backgroundColor: ui.card, borderColor: ui.border },
                shadow,
              ]}
            >
              <Text style={[commonStyles.label, { color: ui.text }]}>
                Tên nhóm
              </Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Tên nhóm"
                placeholderTextColor={ui.muted}
                style={[
                  commonStyles.input,
                  {
                    backgroundColor: ui.input,
                    borderColor: ui.border,
                    color: ui.text,
                  },
                ]}
              />

              <Text style={[commonStyles.label, { color: ui.text }]}>
                Mô tả
              </Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Mô tả nhóm"
                placeholderTextColor={ui.muted}
                multiline
                textAlignVertical="top"
                style={[
                  commonStyles.textArea,
                  {
                    backgroundColor: ui.input,
                    borderColor: ui.border,
                    color: ui.text,
                  },
                ]}
              />

              <Text style={[commonStyles.label, { color: ui.text }]}>
                Ảnh nhóm
              </Text>

              <View style={styles.avatarActions}>
                <Pressable
                  onPress={pickAvatar}
                  style={[
                    styles.avatarActionBtn,
                    { backgroundColor: ui.input },
                  ]}
                >
                  <Ionicons name="image-outline" size={17} color={GREEN} />
                  <Text style={[styles.avatarActionText, { color: ui.text }]}>
                    Chọn ảnh từ điện thoại
                  </Text>
                </Pressable>

                {currentAvatar && (
                  <Pressable
                    onPress={removeAvatar}
                    style={[
                      styles.avatarRemoveBtn,
                      { backgroundColor: "rgba(239,68,68,0.12)" },
                    ]}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={17}
                      color={ui.danger}
                    />
                  </Pressable>
                )}
              </View>

              <Text style={[styles.helperText, { color: ui.muted }]}>
                Nếu xóa ảnh, app sẽ dùng chữ cái đại diện theo tên nhóm.
              </Text>

              <Pressable
                disabled={saving}
                onPress={onSubmit}
                style={[
                  commonStyles.primaryBtn,
                  {
                    marginTop: 20,
                    backgroundColor: GREEN,
                    opacity: saving ? 0.65 : 1,
                  },
                ]}
              >
                {saving ? (
                  <ActivityIndicator color="#063B2B" />
                ) : (
                  <>
                    <Ionicons name="save-outline" size={18} color="#063B2B" />
                    <Text style={commonStyles.primaryBtnText}>
                      Lưu thay đổi
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  center: {
    minHeight: 360,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 10,
    fontFamily: "Faustina_500Medium",
    fontSize: 13,
  },
  previewCard: {
    marginTop: 14,
    borderRadius: 26,
    borderWidth: 1,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  avatarPickerWrap: {
    position: "relative",
  },
  avatarEditBtn: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  previewEyebrow: {
    fontFamily: "Faustina_700Bold",
    fontSize: 10.5,
    letterSpacing: 1.2,
  },
  previewTitle: {
    marginTop: 3,
    fontFamily: "Faustina_700Bold",
    fontSize: 20,
    letterSpacing: -0.3,
  },
  previewDesc: {
    marginTop: 4,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
    lineHeight: 17,
  },
  avatarActions: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  avatarActionBtn: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  avatarActionText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 12.5,
  },
  avatarRemoveBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  helperText: {
    marginTop: 6,
    fontFamily: "Faustina_400Regular",
    fontSize: 11.5,
    lineHeight: 16,
  },
});
