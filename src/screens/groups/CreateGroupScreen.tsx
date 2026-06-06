import React, { useMemo, useState } from "react";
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
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import * as Haptics from "expo-haptics";

import { useTheme } from "../../theme/ThemeContext";
import { createGroup } from "../../services/groups";
import { uploadGroupAvatar } from "../../services/upload";
import type { GroupStackParamList } from "../../app/GroupStack";
import {
  commonStyles,
  getErrMsg,
  getGroupUi,
  getShadow,
  GREEN,
} from "./groupUi";
import FinAvatar from "../../components/fintech/FinAvatar";

type Nav = NativeStackNavigationProp<GroupStackParamList>;

export default function CreateGroupScreen() {
  const nav = useNavigation<Nav>();
  const insets = useSafeAreaInsets();

  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getGroupUi(isDark), [isDark]);
  const shadow = getShadow(isDark);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [avatarLocalUri, setAvatarLocalUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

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
    }
  };

  const removeAvatar = () => {
    setAvatarLocalUri(null);
  };

  const onSubmit = async () => {
    const cleanName = name.trim();

    if (!cleanName) {
      return Alert.alert("Thiếu tên nhóm", "Vui lòng nhập tên nhóm");
    }

    try {
      setSaving(true);

      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch {}

      let uploadedAvatarUrl: string | undefined;

      if (avatarLocalUri) {
        uploadedAvatarUrl = await uploadGroupAvatar(avatarLocalUri);
      }

      const group = await createGroup({
        name: cleanName,
        description: description.trim() || undefined,
        avatarUrl: uploadedAvatarUrl,
      });

      Toast.show({
        type: "success",
        text1: "Đã tạo nhóm",
        text2: "Bạn có thể bắt đầu quản lý tài chính chung.",
      });

      nav.replace("GroupDetail", { groupId: group.id });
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
              Tạo nhóm mới
            </Text>
            <Text style={[commonStyles.h2, { color: ui.muted }]}>
              Tạo không gian quản lý ví, ngân sách, giao dịch và quỹ đóng góp
              chung.
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.previewCard,
            { backgroundColor: ui.card, borderColor: ui.border },
            shadow,
          ]}
        >
          <View style={styles.avatarPickerWrap}>
            <FinAvatar
              uri={avatarLocalUri}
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
              GROUP FINANCE
            </Text>

            <Text
              style={[styles.previewTitle, { color: ui.text }]}
              numberOfLines={1}
            >
              {name.trim() || "Tên nhóm của bạn"}
            </Text>

            <Text
              style={[styles.previewDesc, { color: ui.muted }]}
              numberOfLines={2}
            >
              {description.trim() ||
                "Quản lý chi tiêu, ngân sách và đóng góp chung cùng các thành viên."}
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
          <Text style={[commonStyles.label, { color: ui.text }]}>Tên nhóm</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Ví dụ: Gia đình nhỏ"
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

          <Text style={[commonStyles.label, { color: ui.text }]}>Mô tả</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Mô tả ngắn về mục đích của nhóm"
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

          <Text style={[commonStyles.label, { color: ui.text }]}>Ảnh nhóm</Text>

          <View style={styles.avatarActions}>
            <Pressable
              onPress={pickAvatar}
              style={[styles.avatarActionBtn, { backgroundColor: ui.input }]}
            >
              <Ionicons name="image-outline" size={17} color={GREEN} />
              <Text style={[styles.avatarActionText, { color: ui.text }]}>
                Chọn ảnh từ điện thoại
              </Text>
            </Pressable>

            {avatarLocalUri && (
              <Pressable
                onPress={removeAvatar}
                style={[
                  styles.avatarRemoveBtn,
                  { backgroundColor: "rgba(239,68,68,0.12)" },
                ]}
              >
                <Ionicons name="trash-outline" size={17} color={ui.danger} />
              </Pressable>
            )}
          </View>

          <Text style={[styles.helperText, { color: ui.muted }]}>
            Nếu không chọn ảnh, app sẽ tự hiển thị chữ cái đại diện theo tên
            nhóm.
          </Text>

          <View style={styles.featureBox}>
            <FeatureLine
              icon="wallet-outline"
              text="Tạo ví nhóm và theo dõi số dư chung"
              ui={ui}
            />
            <FeatureLine
              icon="pie-chart-outline"
              text="Thiết lập ngân sách theo tháng"
              ui={ui}
            />
            <FeatureLine
              icon="cash-outline"
              text="Quản lý quỹ đóng góp của từng thành viên"
              ui={ui}
            />
          </View>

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
                <Ionicons
                  name="checkmark-circle-outline"
                  size={18}
                  color="#063B2B"
                />
                <Text style={commonStyles.primaryBtnText}>Tạo nhóm</Text>
              </>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function FeatureLine({
  icon,
  text,
  ui,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  text: string;
  ui: any;
}) {
  return (
    <View style={styles.featureLine}>
      <View
        style={[
          styles.featureIcon,
          { backgroundColor: "rgba(78,236,165,0.16)" },
        ]}
      >
        <Ionicons name={icon} size={15} color={GREEN} />
      </View>
      <Text style={[styles.featureText, { color: ui.muted }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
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
  featureBox: {
    marginTop: 16,
    gap: 10,
  },
  featureLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  featureIcon: {
    width: 28,
    height: 28,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  featureText: {
    flex: 1,
    fontFamily: "Faustina_500Medium",
    fontSize: 12.5,
    lineHeight: 17,
  },
});
