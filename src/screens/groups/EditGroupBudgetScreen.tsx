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
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

import type { GroupStackParamList } from "../../app/GroupStack";
import { useTheme } from "../../theme/ThemeContext";
import { updateGroupBudget } from "../../services/groupFinance";
import {
  commonStyles,
  getErrMsg,
  getGroupUi,
  getShadow,
  GREEN,
} from "./groupUi";

type Rt = RouteProp<GroupStackParamList, "EditGroupBudget">;

function formatMoneyInput(value: string) {
  const n = Number(value || 0);
  if (!n) return "0 đ";
  return n.toLocaleString("vi-VN") + " đ";
}

export default function EditGroupBudgetScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<Rt>();
  const insets = useSafeAreaInsets();

  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getGroupUi(isDark), [isDark]);
  const shadow = getShadow(isDark);

  const { groupId, budgetId, initialBudget } = route.params;

  const [saving, setSaving] = useState(false);

  const [limitAmount, setLimitAmount] = useState(
    initialBudget?.limitAmount != null ? String(initialBudget.limitAmount) : "",
  );

  const [alertThreshold, setAlertThreshold] = useState(
    Number(initialBudget?.alertThreshold || 80),
  );

  const amount = Number(limitAmount || 0);

  const onSubmit = async () => {
    if (!amount || amount <= 0) {
      return Alert.alert("Sai hạn mức", "Hạn mức ngân sách phải lớn hơn 0.");
    }

    try {
      setSaving(true);

      await updateGroupBudget(groupId, budgetId, {
        limitAmount: amount,
        alertThreshold,
        notifyInApp: true,
      });

      Toast.show({
        type: "success",
        text1: "Đã cập nhật ngân sách",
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
              Chỉnh sửa ngân sách
            </Text>
            <Text style={[commonStyles.h2, { color: ui.muted }]}>
              Chỉ cập nhật hạn mức và ngưỡng cảnh báo. Tháng, ví và danh mục đã
              được khóa.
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
          <View style={styles.previewIcon}>
            <Ionicons name="pie-chart-outline" size={26} color="#063B2B" />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={[styles.previewLabel, { color: ui.muted }]}>
              Hạn mức ngân sách
            </Text>

            <Text style={[styles.previewAmount, { color: ui.text }]}>
              {formatMoneyInput(limitAmount)}
            </Text>

            <Text
              style={[styles.previewDesc, { color: ui.muted }]}
              numberOfLines={1}
            >
              Cảnh báo khi đạt {alertThreshold}% hạn mức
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
            Thông tin định danh
          </Text>

          <View
            style={[
              styles.lockedBox,
              { backgroundColor: ui.input, borderColor: ui.border },
            ]}
          >
            <ReadonlyRow
              icon="calendar-outline"
              label="Tháng"
              value={initialBudget?.month || "--"}
              ui={ui}
            />

            <ReadonlyRow
              icon="wallet-outline"
              label="Ví"
              value={initialBudget?.walletName || "Tất cả ví"}
              ui={ui}
            />

            <ReadonlyRow
              icon="folder-outline"
              label="Danh mục"
              value={initialBudget?.categoryName || "Tất cả danh mục"}
              ui={ui}
            />
          </View>

          <View style={[styles.lockNote, { backgroundColor: `${GREEN}14` }]}>
            <Ionicons name="lock-closed-outline" size={16} color={GREEN} />
            <Text style={[styles.lockNoteText, { color: ui.muted }]}>
              Tháng, ví và danh mục là bộ định danh của ngân sách. Muốn đổi các
              thông tin này, hãy tạo ngân sách mới.
            </Text>
          </View>

          <Text style={[commonStyles.label, { color: ui.text }]}>Hạn mức</Text>

          <TextInput
            value={limitAmount}
            onChangeText={setLimitAmount}
            keyboardType="numeric"
            placeholder="3000000"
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
            Ngưỡng cảnh báo
          </Text>

          <View style={styles.chipWrap}>
            {[70, 80, 90, 100].map((n) => (
              <Pressable
                key={n}
                onPress={() => setAlertThreshold(n)}
                style={[
                  styles.chip,
                  {
                    backgroundColor:
                      alertThreshold === n ? "rgba(78,236,165,0.26)" : ui.input,
                    borderColor: alertThreshold === n ? GREEN : ui.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: alertThreshold === n ? GREEN : ui.text },
                  ]}
                >
                  {n}%
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={[styles.hintBox, { backgroundColor: ui.input }]}>
            <Ionicons name="notifications-outline" size={16} color={GREEN} />
            <Text style={[styles.hintText, { color: ui.muted }]}>
              Khi chi tiêu đạt {alertThreshold}% hạn mức, hệ thống sẽ tạo thông
              báo cảnh báo trong app.
            </Text>
          </View>

          <Pressable
            disabled={saving || !amount}
            onPress={onSubmit}
            style={[
              commonStyles.primaryBtn,
              {
                marginTop: 20,
                backgroundColor: GREEN,
                opacity: saving || !amount ? 0.6 : 1,
              },
            ]}
          >
            {saving ? (
              <ActivityIndicator color="#063B2B" />
            ) : (
              <>
                <Ionicons name="save-outline" size={18} color="#063B2B" />
                <Text style={commonStyles.primaryBtnText}>Lưu thay đổi</Text>
              </>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ReadonlyRow({
  icon,
  label,
  value,
  ui,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  value: string;
  ui: any;
}) {
  return (
    <View style={styles.readonlyRow}>
      <View style={styles.readonlyLeft}>
        <Ionicons name={icon} size={16} color={GREEN} />
        <Text style={[styles.readonlyLabel, { color: ui.muted }]}>{label}</Text>
      </View>

      <View style={styles.readonlyRight}>
        <Text
          style={[styles.readonlyValue, { color: ui.text }]}
          numberOfLines={1}
        >
          {value}
        </Text>
        <Ionicons name="lock-closed-outline" size={13} color={ui.subtle} />
      </View>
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
  previewIcon: {
    width: 58,
    height: 58,
    borderRadius: 22,
    backgroundColor: GREEN,
    alignItems: "center",
    justifyContent: "center",
  },
  previewLabel: {
    fontFamily: "Faustina_500Medium",
    fontSize: 12.5,
  },
  previewAmount: {
    marginTop: 3,
    fontFamily: "Faustina_700Bold",
    fontSize: 27,
    letterSpacing: -0.5,
  },
  previewDesc: {
    marginTop: 4,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
  },
  lockedBox: {
    marginTop: 8,
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  readonlyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  readonlyLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  readonlyRight: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 6,
  },
  readonlyLabel: {
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
  },
  readonlyValue: {
    flexShrink: 1,
    textAlign: "right",
    fontFamily: "Faustina_700Bold",
    fontSize: 12.5,
  },
  lockNote: {
    marginTop: 12,
    borderRadius: 16,
    padding: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  lockNoteText: {
    flex: 1,
    fontFamily: "Faustina_400Regular",
    fontSize: 12,
    lineHeight: 17,
  },
  chipWrap: {
    marginTop: 8,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  chipText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 12.5,
  },
  hintBox: {
    marginTop: 14,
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
});
