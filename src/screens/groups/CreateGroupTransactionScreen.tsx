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
  createGroupTransaction,
  getGroupCategories,
  getGroupWallets,
  GroupCategory,
  GroupCategoryType,
  GroupWallet,
} from "../../services/groupFinance";
import IconBubble from "../../components/fintech/IconBubble";

type Rt = RouteProp<GroupStackParamList, "CreateGroupTransaction">;

function formatMoney(value: string) {
  const n = Number(value || 0);
  if (!n) return "0 đ";
  return n.toLocaleString("vi-VN") + " đ";
}

export default function CreateGroupTransactionScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<Rt>();
  const insets = useSafeAreaInsets();

  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getGroupUi(isDark), [isDark]);
  const shadow = getShadow(isDark);

  const { groupId } = route.params;

  const [wallets, setWallets] = useState<GroupWallet[]>([]);
  const [categories, setCategories] = useState<GroupCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [type, setType] = useState<GroupCategoryType>("expense");
  const [walletId, setWalletId] = useState<number | null>(null);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  const filteredCategories = categories.filter((c) => c.type === type);
  const selectedWallet = wallets.find((w) => w.id === walletId);
  const selectedCategory = categories.find((c) => c.id === categoryId);

  const amountNumber = Number(amount || 0);
  const isIncome = type === "income";

  const load = useCallback(async () => {
    try {
      setLoading(true);

      const [w, c] = await Promise.all([
        getGroupWallets(groupId),
        getGroupCategories(groupId),
      ]);

      setWallets(Array.isArray(w) ? w : []);
      setCategories(Array.isArray(c) ? c : []);

      if (Array.isArray(w) && w[0]) {
        setWalletId(w[0].id);
      }

      const firstExpense = Array.isArray(c)
        ? c.find((x) => x.type === "expense")
        : null;

      if (firstExpense) {
        setCategoryId(firstExpense.id);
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

  const changeType = (nextType: GroupCategoryType) => {
    setType(nextType);

    const first = categories.find((c) => c.type === nextType);
    setCategoryId(first?.id ?? null);
  };

  const onSubmit = async () => {
    const money = Number(amount);

    if (!walletId) {
      return Alert.alert("Thiếu ví nhóm", "Vui lòng tạo hoặc chọn ví nhóm.");
    }

    if (!categoryId) {
      return Alert.alert("Thiếu danh mục", "Vui lòng tạo hoặc chọn danh mục.");
    }

    if (!money || money <= 0) {
      return Alert.alert("Sai số tiền", "Số tiền phải lớn hơn 0.");
    }

    try {
      setSaving(true);

      await createGroupTransaction(groupId, {
        groupWalletId: walletId,
        groupCategoryId: categoryId,
        amount: money,
        description: description.trim() || undefined,
      });

      Toast.show({ type: "success", text1: "Đã tạo giao dịch nhóm" });
      nav.goBack();
    } catch (e) {
      Toast.show({ type: "error", text1: getErrMsg(e) });
    } finally {
      setSaving(false);
    }
  };

  const categoryColor = normalizeColor(
    selectedCategory?.color,
    isIncome ? GREEN : "#F97316",
  );

  const categoryIcon = normalizeIcon(
    selectedCategory?.icon,
    isIncome ? "cash-outline" : "cart-outline",
  );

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
              Thêm giao dịch
            </Text>
            <Text style={[commonStyles.h2, { color: ui.muted }]}>
              Ghi nhận thu hoặc chi cho ví chung của nhóm.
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
          <IconBubble icon={categoryIcon} color={categoryColor} size={58} />

          <View style={{ flex: 1 }}>
            <Text style={[styles.previewLabel, { color: ui.muted }]}>
              {isIncome ? "Khoản thu nhóm" : "Khoản chi nhóm"}
            </Text>

            <Text
              style={[
                styles.previewAmount,
                { color: isIncome ? GREEN : ui.danger },
              ]}
              numberOfLines={1}
            >
              {isIncome ? "+" : "-"}
              {formatMoney(amount)}
            </Text>

            <Text
              style={[styles.previewDesc, { color: ui.muted }]}
              numberOfLines={1}
            >
              {selectedCategory?.name || "Chưa chọn danh mục"} •{" "}
              {selectedWallet?.name || "Chưa chọn ví"}
            </Text>
          </View>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={GREEN} />
            <Text style={[styles.loadingText, { color: ui.muted }]}>
              Đang tải dữ liệu...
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
              Loại giao dịch
            </Text>

            <View style={styles.typeRow}>
              <TypeButton
                label="Chi tiêu"
                icon="arrow-up-circle-outline"
                active={type === "expense"}
                color={ui.danger}
                ui={ui}
                onPress={() => changeType("expense")}
              />
              <TypeButton
                label="Thu nhập"
                icon="arrow-down-circle-outline"
                active={type === "income"}
                color={GREEN}
                ui={ui}
                onPress={() => changeType("income")}
              />
            </View>

            <Text style={[commonStyles.label, { color: ui.text }]}>
              Ví nhóm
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

            <Text style={[commonStyles.label, { color: ui.text }]}>
              Danh mục
            </Text>

            <View style={styles.chipWrap}>
              {filteredCategories.map((c) => (
                <IconChip
                  key={c.id}
                  label={c.name}
                  icon={normalizeIcon(
                    c.icon,
                    isIncome ? "cash-outline" : "cart-outline",
                  )}
                  color={normalizeColor(c.color, isIncome ? GREEN : "#F97316")}
                  active={categoryId === c.id}
                  ui={ui}
                  onPress={() => setCategoryId(c.id)}
                />
              ))}
            </View>

            {wallets.length === 0 || filteredCategories.length === 0 ? (
              <View style={[styles.warningBox, { backgroundColor: ui.input }]}>
                <Ionicons
                  name="alert-circle-outline"
                  size={18}
                  color={ui.warning}
                />
                <Text style={[styles.warningText, { color: ui.muted }]}>
                  Cần có ít nhất một ví nhóm và một danh mục{" "}
                  {type === "income" ? "thu nhập" : "chi tiêu"} trước khi tạo
                  giao dịch.
                </Text>
              </View>
            ) : null}

            <Text style={[commonStyles.label, { color: ui.text }]}>
              Số tiền
            </Text>

            <TextInput
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
              placeholder="0"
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
              placeholder={
                isIncome ? "Ví dụ: Thành viên đóng quỹ" : "Ví dụ: Mua đồ ăn tối"
              }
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

            <Pressable
              disabled={
                saving ||
                !amountNumber ||
                wallets.length === 0 ||
                filteredCategories.length === 0
              }
              onPress={onSubmit}
              style={[
                commonStyles.primaryBtn,
                {
                  marginTop: 20,
                  backgroundColor: GREEN,
                  opacity:
                    saving ||
                    !amountNumber ||
                    wallets.length === 0 ||
                    filteredCategories.length === 0
                      ? 0.6
                      : 1,
                },
              ]}
            >
              {saving ? (
                <ActivityIndicator color="#063B2B" />
              ) : (
                <>
                  <Ionicons name="save-outline" size={18} color="#063B2B" />
                  <Text style={commonStyles.primaryBtnText}>Lưu giao dịch</Text>
                </>
              )}
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function TypeButton({
  label,
  icon,
  active,
  color,
  ui,
  onPress,
}: {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  active: boolean;
  color: string;
  ui: any;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.typeBtn,
        {
          backgroundColor: active ? `${color}22` : ui.input,
          borderColor: active ? color : ui.border,
        },
      ]}
    >
      <Ionicons name={icon} size={17} color={active ? color : ui.muted} />
      <Text style={[styles.typeText, { color: active ? color : ui.text }]}>
        {label}
      </Text>
    </Pressable>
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
  typeRow: {
    marginTop: 8,
    flexDirection: "row",
    gap: 12,
  },
  typeBtn: {
    flex: 1,
    height: 42,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 7,
  },
  typeText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13,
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
});
