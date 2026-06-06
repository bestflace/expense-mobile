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
  createGroupBudget,
  getGroupCategories,
  getGroupWallets,
  GroupCategory,
  GroupWallet,
} from "../../services/groupFinance";
import IconBubble from "../../components/fintech/IconBubble";

type Rt = RouteProp<GroupStackParamList, "CreateGroupBudget">;

function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function formatMoney(value: string) {
  const n = Number(value || 0);
  if (!n) return "0 đ";
  return n.toLocaleString("vi-VN") + " đ";
}

export default function CreateGroupBudgetScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<Rt>();
  const insets = useSafeAreaInsets();

  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getGroupUi(isDark), [isDark]);
  const shadow = getShadow(isDark);

  const { groupId, defaultMonth } = route.params;

  const [wallets, setWallets] = useState<GroupWallet[]>([]);
  const [categories, setCategories] = useState<GroupCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [month, setMonth] = useState(defaultMonth || currentMonth());
  const [walletId, setWalletId] = useState<number | null>(null);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [limitAmount, setLimitAmount] = useState("");
  const [alertThreshold, setAlertThreshold] = useState(80);

  const expenseCategories = categories.filter((c) => c.type === "expense");
  const selectedWallet = wallets.find((w) => w.id === walletId);
  const selectedCategory = expenseCategories.find((c) => c.id === categoryId);
  const amountNumber = Number(limitAmount || 0);

  const load = useCallback(async () => {
    try {
      setLoading(true);

      const [w, c] = await Promise.all([
        getGroupWallets(groupId),
        getGroupCategories(groupId, { type: "expense" }),
      ]);

      setWallets(Array.isArray(w) ? w : []);
      setCategories(Array.isArray(c) ? c : []);

      if (Array.isArray(w) && w[0]) {
        setWalletId(w[0].id);
      }

      if (Array.isArray(c) && c[0]) {
        setCategoryId(c[0].id);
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
    const amount = Number(limitAmount);

    if (!/^\d{4}-\d{2}$/.test(month.trim())) {
      return Alert.alert(
        "Sai định dạng tháng",
        "Tháng phải có dạng YYYY-MM, ví dụ 2026-05.",
      );
    }

    if (!amount || amount <= 0) {
      return Alert.alert("Sai hạn mức", "Hạn mức ngân sách phải lớn hơn 0.");
    }

    try {
      setSaving(true);

      await createGroupBudget(groupId, {
        groupCategoryId: categoryId,
        groupWalletId: walletId,
        month: month.trim(),
        limitAmount: amount,
        alertThreshold,
        notifyInApp: true,
        notifyEmail: false,
      });

      Toast.show({ type: "success", text1: "Đã tạo ngân sách nhóm" });
      nav.goBack();
    } catch (e) {
      Toast.show({ type: "error", text1: getErrMsg(e) });
    } finally {
      setSaving(false);
    }
  };

  const previewColor = normalizeColor(selectedCategory?.color, "#F97316");
  const previewIcon = normalizeIcon(selectedCategory?.icon, "cart-outline");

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
              Tạo ngân sách
            </Text>
            <Text style={[commonStyles.h2, { color: ui.muted }]}>
              Thiết lập hạn mức chi tiêu theo tháng cho nhóm.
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
          <IconBubble icon={previewIcon} color={previewColor} size={58} />

          <View style={{ flex: 1 }}>
            <Text style={[styles.previewLabel, { color: ui.muted }]}>
              Hạn mức ngân sách
            </Text>

            <Text
              style={[styles.previewAmount, { color: ui.text }]}
              numberOfLines={1}
            >
              {formatMoney(limitAmount)}
            </Text>

            <Text
              style={[styles.previewDesc, { color: ui.muted }]}
              numberOfLines={1}
            >
              {month || "YYYY-MM"} • {selectedWallet?.name || "Tất cả ví"} •{" "}
              {selectedCategory?.name || "Tất cả danh mục"}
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
            <Text style={[commonStyles.label, { color: ui.text }]}>Tháng</Text>
            <TextInput
              value={month}
              onChangeText={setMonth}
              placeholder="YYYY-MM"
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
              Ví áp dụng
            </Text>

            <View style={styles.chipWrap}>
              <IconChip
                label="Tất cả ví"
                icon="apps-outline"
                color={GREEN}
                active={walletId === null}
                ui={ui}
                onPress={() => setWalletId(null)}
              />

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
              Danh mục chi
            </Text>

            <View style={styles.chipWrap}>
              <IconChip
                label="Tất cả danh mục"
                icon="grid-outline"
                color="#F97316"
                active={categoryId === null}
                ui={ui}
                onPress={() => setCategoryId(null)}
              />

              {expenseCategories.map((c) => (
                <IconChip
                  key={c.id}
                  label={c.name}
                  icon={normalizeIcon(c.icon, "cart-outline")}
                  color={normalizeColor(c.color, "#F97316")}
                  active={categoryId === c.id}
                  ui={ui}
                  onPress={() => setCategoryId(c.id)}
                />
              ))}
            </View>

            {wallets.length === 0 || expenseCategories.length === 0 ? (
              <View style={[styles.warningBox, { backgroundColor: ui.input }]}>
                <Ionicons
                  name="alert-circle-outline"
                  size={18}
                  color={ui.warning}
                />
                <Text style={[styles.warningText, { color: ui.muted }]}>
                  Nên tạo ít nhất một ví nhóm và một danh mục chi để ngân sách
                  theo dõi chính xác hơn.
                </Text>
              </View>
            ) : null}

            <Text style={[commonStyles.label, { color: ui.text }]}>
              Hạn mức
            </Text>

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
                <SimpleChip
                  key={n}
                  label={`${n}%`}
                  active={alertThreshold === n}
                  onPress={() => setAlertThreshold(n)}
                  ui={ui}
                />
              ))}
            </View>

            <View style={[styles.hintBox, { backgroundColor: `${GREEN}14` }]}>
              <Ionicons name="notifications-outline" size={16} color={GREEN} />
              <Text style={[styles.hintText, { color: ui.muted }]}>
                Khi chi tiêu đạt {alertThreshold}% hạn mức, hệ thống sẽ tạo
                thông báo trong app.
              </Text>
            </View>

            <Pressable
              disabled={saving || !amountNumber}
              onPress={onSubmit}
              style={[
                commonStyles.primaryBtn,
                {
                  marginTop: 20,
                  backgroundColor: GREEN,
                  opacity: saving || !amountNumber ? 0.6 : 1,
                },
              ]}
            >
              {saving ? (
                <ActivityIndicator color="#063B2B" />
              ) : (
                <>
                  <Ionicons name="save-outline" size={18} color="#063B2B" />
                  <Text style={commonStyles.primaryBtnText}>Lưu ngân sách</Text>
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

function SimpleChip({
  label,
  active,
  onPress,
  ui,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  ui: any;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.simpleChip,
        {
          backgroundColor: active ? "rgba(78,236,165,0.26)" : ui.input,
          borderColor: active ? GREEN : ui.border,
        },
      ]}
    >
      <Text style={[styles.chipText, { color: active ? GREEN : ui.text }]}>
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
  simpleChip: {
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    paddingHorizontal: 13,
    alignItems: "center",
    justifyContent: "center",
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
