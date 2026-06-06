import React, { useCallback, useMemo, useState } from "react";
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
import {
  RouteProp,
  useFocusEffect,
  useNavigation,
  useRoute,
} from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

import { useTheme } from "../../theme/ThemeContext";
import type { GroupStackParamList } from "../../app/GroupStack";
import {
  commonStyles,
  getErrMsg,
  getGroupUi,
  getShadow,
  GREEN,
  normalizeColor,
  normalizeIcon,
} from "./groupUi";
import {
  createContributionPlan,
  getGroupWallets,
  GroupWallet,
} from "../../services/groupFinance";
import IconBubble from "../../components/fintech/IconBubble";

type Rt = RouteProp<GroupStackParamList, "CreateContributionPlan">;

function formatMoney(value: string) {
  const n = Number(value || 0);
  if (!n) return "0 đ";
  return n.toLocaleString("vi-VN") + " đ";
}

function todayPlus(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

export default function CreateContributionPlanScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<Rt>();
  const insets = useSafeAreaInsets();

  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getGroupUi(isDark), [isDark]);
  const shadow = getShadow(isDark);

  const { groupId } = route.params;

  const [wallets, setWallets] = useState<GroupWallet[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [walletId, setWalletId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [dueDate, setDueDate] = useState(todayPlus(7));

  const selectedWallet = wallets.find((w) => w.id === walletId);
  const amount = targetAmount ? Number(targetAmount) : null;

  const load = useCallback(async () => {
    try {
      setLoading(true);

      const w = await getGroupWallets(groupId);
      setWallets(Array.isArray(w) ? w : []);

      if (Array.isArray(w) && w[0]) {
        setWalletId(w[0].id);
      }
    } catch (e) {
      Toast.show({ type: "error", text1: getErrMsg(e) });
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onSubmit = async () => {
    const cleanTitle = title.trim();
    const cleanDueDate = dueDate.trim();
    const target = targetAmount ? Number(targetAmount) : null;

    if (!walletId) {
      return Alert.alert("Thiếu ví nhóm", "Vui lòng chọn ví nhận đóng góp.");
    }

    if (!cleanTitle) {
      return Alert.alert("Thiếu tiêu đề", "Vui lòng nhập tên quỹ.");
    }

    if (target != null && (!target || target <= 0)) {
      return Alert.alert("Sai số tiền", "Mục tiêu đóng góp phải lớn hơn 0.");
    }

    if (cleanDueDate && !/^\d{4}-\d{2}-\d{2}$/.test(cleanDueDate)) {
      return Alert.alert("Sai hạn đóng", "Hạn đóng nên có dạng YYYY-MM-DD.");
    }

    try {
      setSaving(true);

      const plan = await createContributionPlan(groupId, {
        groupWalletId: walletId,
        title: cleanTitle,
        description: description.trim() || undefined,
        targetAmount: target,
        dueDate: cleanDueDate || null,
      });

      Toast.show({ type: "success", text1: "Đã tạo quỹ đóng góp" });

      nav.replace("ContributionPlanDetail", {
        groupId,
        planId: plan.id,
        myRole: "owner",
      });
    } catch (e) {
      Toast.show({ type: "error", text1: getErrMsg(e) });
    } finally {
      setSaving(false);
    }
  };

  const walletColor = normalizeColor(selectedWallet?.color, GREEN);
  const walletIcon = normalizeIcon(selectedWallet?.icon, "cash-outline");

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
        <View style={styles.headerRow}>
          <Pressable onPress={() => nav.goBack()} style={commonStyles.backBtn}>
            <Ionicons name="chevron-back" size={24} color={ui.text} />
          </Pressable>

          <View style={{ flex: 1 }}>
            <Text style={[commonStyles.h1, { color: ui.text }]}>
              Tạo quỹ đóng góp
            </Text>
            <Text style={[commonStyles.h2, { color: ui.muted }]}>
              Tạo quỹ để phân bổ và theo dõi đóng góp của từng thành viên.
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
          <IconBubble icon={walletIcon} color={walletColor} size={58} />

          <View style={{ flex: 1 }}>
            <Text style={[styles.previewLabel, { color: ui.muted }]}>
              Mục tiêu quỹ
            </Text>

            <Text
              style={[styles.previewAmount, { color: ui.text }]}
              numberOfLines={1}
            >
              {formatMoney(targetAmount)}
            </Text>

            <Text
              style={[styles.previewDesc, { color: ui.muted }]}
              numberOfLines={1}
            >
              {title.trim() || "Tên quỹ"} •{" "}
              {selectedWallet?.name || "Chưa chọn ví"}
            </Text>
          </View>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={GREEN} />
            <Text style={[styles.loadingText, { color: ui.muted }]}>
              Đang tải ví nhóm...
            </Text>
          </View>
        ) : (
          <View
            style={[
              commonStyles.card,
              { backgroundColor: ui.card, borderColor: ui.border },
              shadow,
            ]}
          >
            <Text style={[commonStyles.label, { color: ui.text }]}>
              Ví nhận tiền
            </Text>

            <View style={styles.chipWrap}>
              {wallets.map((w) => (
                <IconChip
                  key={w.id}
                  label={w.name}
                  icon={normalizeIcon(w.icon, "wallet-outline")}
                  color={normalizeColor(w.color, GREEN)}
                  active={walletId === w.id}
                  ui={ui}
                  onPress={() => setWalletId(w.id)}
                />
              ))}
            </View>

            {wallets.length === 0 && (
              <View style={[styles.warningBox, { backgroundColor: ui.input }]}>
                <Ionicons
                  name="alert-circle-outline"
                  size={18}
                  color={ui.warning}
                />
                <Text style={[styles.warningText, { color: ui.muted }]}>
                  Cần tạo ít nhất một ví nhóm trước khi tạo quỹ đóng góp.
                </Text>
              </View>
            )}

            <Text style={[commonStyles.label, { color: ui.text }]}>
              Tên quỹ
            </Text>

            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Ví dụ: Quỹ tiền nhà tháng 5"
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
              placeholder="Mô tả ngắn về mục đích đóng góp"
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
              Mục tiêu tiền
            </Text>

            <TextInput
              value={targetAmount}
              onChangeText={setTargetAmount}
              keyboardType="numeric"
              placeholder="6000000"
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
              Hạn đóng
            </Text>

            <TextInput
              value={dueDate}
              onChangeText={setDueDate}
              placeholder="YYYY-MM-DD"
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

            <View style={[styles.hintBox, { backgroundColor: `${GREEN}14` }]}>
              <Ionicons
                name="information-circle-outline"
                size={16}
                color={GREEN}
              />
              <Text style={[styles.hintText, { color: ui.muted }]}>
                Sau khi tạo quỹ, vào chi tiết quỹ để phân bổ số tiền cần đóng
                cho từng thành viên.
              </Text>
            </View>

            <Pressable
              disabled={saving || !walletId || !title.trim()}
              onPress={onSubmit}
              style={[
                commonStyles.primaryBtn,
                {
                  marginTop: 20,
                  backgroundColor: GREEN,
                  opacity: saving || !walletId || !title.trim() ? 0.6 : 1,
                },
              ]}
            >
              {saving ? (
                <ActivityIndicator color="#063B2B" />
              ) : (
                <>
                  <Ionicons
                    name="add-circle-outline"
                    size={18}
                    color="#063B2B"
                  />
                  <Text style={commonStyles.primaryBtnText}>Tạo quỹ</Text>
                </>
              )}
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function IconChip({
  label,
  icon,
  color,
  active,
  ui,
  onPress,
}: {
  label: string;
  icon: string;
  color: string;
  active: boolean;
  ui: any;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.iconChip,
        {
          backgroundColor: active ? `${color}22` : ui.input,
          borderColor: active ? color : ui.border,
        },
      ]}
    >
      <Ionicons
        name={icon as React.ComponentProps<typeof Ionicons>["name"]}
        size={15}
        color={active ? color : ui.muted}
      />
      <Text style={[styles.chipText, { color: ui.text }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  center: {
    minHeight: 300,
    alignItems: "center",
    justifyContent: "center",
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
  chipWrap: {
    marginTop: 8,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  iconChip: {
    maxWidth: "100%",
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    paddingHorizontal: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  chipText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 12.5,
  },
  warningBox: {
    marginTop: 14,
    borderRadius: 16,
    padding: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  warningText: {
    flex: 1,
    fontFamily: "Faustina_400Regular",
    fontSize: 12,
    lineHeight: 17,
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
