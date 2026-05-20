import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

import type { GroupStackParamList } from "../../app/GroupStack";
import { useTheme } from "../../theme/ThemeContext";
import { createGroupReminder } from "../../services/groupReminder";
import {
  commonStyles,
  getErrMsg,
  getGroupUi,
  getShadow,
  GREEN,
} from "./groupUi";

type Rt = RouteProp<GroupStackParamList, "CreateGroupReminder">;

function defaultDateTime() {
  const d = new Date();
  d.setHours(d.getHours() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}T${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes(),
  ).padStart(2, "0")}:00+07:00`;
}

export default function CreateGroupReminderScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<Rt>();
  const insets = useSafeAreaInsets();

  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getGroupUi(isDark), [isDark]);
  const shadow = getShadow(isDark);

  const { groupId } = route.params;

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [remindAt, setRemindAt] = useState(defaultDateTime());
  const [isRecurring, setIsRecurring] = useState(false);
  const [frequency, setFrequency] = useState<"daily" | "weekly" | "monthly">(
    "weekly",
  );
  const [saving, setSaving] = useState(false);

  const onSubmit = async () => {
    const cleanTitle = title.trim();

    if (!cleanTitle) {
      return Alert.alert("Thiếu tiêu đề", "Vui lòng nhập tiêu đề nhắc nhở");
    }

    if (!remindAt.trim()) {
      return Alert.alert("Thiếu thời gian", "Vui lòng nhập thời gian nhắc nhở");
    }

    try {
      setSaving(true);
      await createGroupReminder(groupId, {
        title: cleanTitle,
        message: message.trim() || undefined,
        remindAt: remindAt.trim(),
        channel: "in_app",
        isRecurring,
        frequency: isRecurring ? frequency : null,
        interval: isRecurring ? 1 : null,
        timezone: "Asia/Ho_Chi_Minh",
      });

      Toast.show({ type: "success", text1: "Đã tạo nhắc nhở nhóm" });
      nav.goBack();
    } catch (e) {
      Toast.show({ type: "error", text1: getErrMsg(e) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[commonStyles.root, { backgroundColor: ui.bg }]}>
      <View style={{ height: insets.top, backgroundColor: ui.bg }} />

      <ScrollView
        style={commonStyles.page}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: 10,
          paddingBottom: insets.bottom + 28,
        }}
      >
        <Pressable onPress={() => nav.goBack()} style={commonStyles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={ui.text} />
        </Pressable>

        <Text style={[commonStyles.h1, { color: ui.text }]}>Tạo nhắc nhở</Text>
        <Text style={[commonStyles.h2, { color: ui.muted }]}>
          Tạo lịch nhắc cho các thành viên trong nhóm.
        </Text>

        <View
          style={[
            commonStyles.card,
            { backgroundColor: ui.card, borderColor: ui.border },
            shadow,
          ]}
        >
          <Text style={[commonStyles.label, { color: ui.text }]}>Tiêu đề</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Ví dụ: Đóng quỹ tiền nhà"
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

          <Text style={[commonStyles.label, { color: ui.text }]}>Nội dung</Text>
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="Cả nhà nhớ đóng quỹ trước cuối tuần nhé."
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
            Thời gian nhắc
          </Text>
          <TextInput
            value={remindAt}
            onChangeText={setRemindAt}
            placeholder="2026-05-25T09:00:00+07:00"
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

          <Text style={[commonStyles.label, { color: ui.text }]}>Lặp lại</Text>
          <View style={styles.chipWrap}>
            <Chip
              label="Không lặp"
              active={!isRecurring}
              onPress={() => setIsRecurring(false)}
              ui={ui}
            />
            <Chip
              label="Có lặp"
              active={isRecurring}
              onPress={() => setIsRecurring(true)}
              ui={ui}
            />
          </View>

          {isRecurring && (
            <>
              <Text style={[commonStyles.label, { color: ui.text }]}>
                Tần suất
              </Text>
              <View style={styles.chipWrap}>
                <Chip
                  label="Hằng ngày"
                  active={frequency === "daily"}
                  onPress={() => setFrequency("daily")}
                  ui={ui}
                />
                <Chip
                  label="Hằng tuần"
                  active={frequency === "weekly"}
                  onPress={() => setFrequency("weekly")}
                  ui={ui}
                />
                <Chip
                  label="Hằng tháng"
                  active={frequency === "monthly"}
                  onPress={() => setFrequency("monthly")}
                  ui={ui}
                />
              </View>
            </>
          )}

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
              <Text style={commonStyles.primaryBtnText}>Tạo nhắc nhở</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

function Chip({ label, active, onPress, ui }: any) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: active ? "rgba(78,236,165,0.32)" : ui.input,
          borderColor: active ? GREEN : ui.border,
        },
      ]}
    >
      <Text style={[styles.chipText, { color: ui.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chipWrap: { marginTop: 8, flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    justifyContent: "center",
  },
  chipText: { fontFamily: "Faustina_700Bold", fontSize: 12.5 },
});
