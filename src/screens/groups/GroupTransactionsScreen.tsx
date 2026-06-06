import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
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
  deleteGroupTransaction,
  getGroupTransactions,
  GroupTransaction,
} from "../../services/groupFinance";
import IconBubble from "../../components/fintech/IconBubble";
import FinAvatar from "../../components/fintech/FinAvatar";

type Rt = RouteProp<GroupStackParamList, "GroupTransactions">;

function formatMoney(value: number) {
  return Number(value || 0).toLocaleString("vi-VN") + " đ";
}

function formatDate(value?: string) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return `${String(d.getDate()).padStart(2, "0")}/${String(
    d.getMonth() + 1,
  ).padStart(2, "0")}/${d.getFullYear()}`;
}

export default function GroupTransactionsScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<Rt>();
  const insets = useSafeAreaInsets();

  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getGroupUi(isDark), [isDark]);
  const shadow = getShadow(isDark);

  const { groupId, groupName } = route.params;

  const [items, setItems] = useState<GroupTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  const totalIncome = items
    .filter((x) => x.categoryType === "income")
    .reduce((s, x) => s + Number(x.amount || 0), 0);

  const totalExpense = items
    .filter((x) => x.categoryType === "expense")
    .reduce((s, x) => s + Number(x.amount || 0), 0);

  const balance = totalIncome - totalExpense;

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getGroupTransactions(groupId, { limit: 100 });
      setItems(Array.isArray(data) ? data : []);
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

  const onDelete = (item: GroupTransaction) => {
    Alert.alert("Xóa giao dịch", "Bạn có chắc muốn xóa giao dịch này?", [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteGroupTransaction(groupId, item.id);
            Toast.show({ type: "success", text1: "Đã xóa giao dịch" });
            load();
          } catch (e) {
            Toast.show({ type: "error", text1: getErrMsg(e) });
          }
        },
      },
    ]);
  };

  return (
    <View style={[commonStyles.root, { backgroundColor: ui.bg }]}>
      <View style={{ height: insets.top, backgroundColor: ui.bg }} />

      <View style={commonStyles.page}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => nav.goBack()} style={commonStyles.backBtn}>
            <Ionicons name="chevron-back" size={24} color={ui.text} />
          </Pressable>

          <View style={{ flex: 1 }}>
            <Text style={[commonStyles.h1, { color: ui.text }]}>
              Giao dịch nhóm
            </Text>
            <Text
              style={[commonStyles.h2, { color: ui.muted }]}
              numberOfLines={1}
            >
              {groupName || "Lịch sử thu chi chung"}
            </Text>
          </View>

          <Pressable
            onPress={() => nav.navigate("CreateGroupTransaction", { groupId })}
            style={[styles.addBtn, { backgroundColor: GREEN }]}
          >
            <Ionicons name="add" size={20} color="#063B2B" />
          </Pressable>
        </View>

        <View
          style={[
            styles.heroCard,
            { backgroundColor: ui.card, borderColor: ui.border },
            shadow,
          ]}
        >
          <Text style={[styles.heroLabel, { color: ui.muted }]}>
            Chênh lệch thu chi nhóm
          </Text>
          <Text
            style={[
              styles.heroValue,
              { color: balance >= 0 ? ui.text : ui.danger },
            ]}
          >
            {balance >= 0 ? "+" : "-"}
            {formatMoney(Math.abs(balance))}
          </Text>

          <View style={styles.statsRow}>
            <View
              style={[
                styles.statPill,
                { backgroundColor: "rgba(78,236,165,0.16)" },
              ]}
            >
              <Ionicons
                name="arrow-down-circle-outline"
                size={15}
                color={GREEN}
              />
              <Text style={[styles.statText, { color: ui.text }]}>
                Thu {formatMoney(totalIncome)}
              </Text>
            </View>

            <View
              style={[
                styles.statPill,
                { backgroundColor: "rgba(239,68,68,0.12)" },
              ]}
            >
              <Ionicons
                name="arrow-up-circle-outline"
                size={15}
                color={ui.danger}
              />
              <Text style={[styles.statText, { color: ui.text }]}>
                Chi {formatMoney(totalExpense)}
              </Text>
            </View>
          </View>
        </View>

        <Text style={[commonStyles.sectionTitle, { color: ui.text }]}>
          Giao dịch gần đây
        </Text>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={GREEN} />
          </View>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(item) => String(item.id)}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingBottom: insets.bottom + 90,
              flexGrow: items.length === 0 ? 1 : undefined,
            }}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <Ionicons
                  name="swap-horizontal-outline"
                  size={60}
                  color={GREEN}
                />
                <Text style={[styles.emptyTitle, { color: ui.text }]}>
                  Chưa có giao dịch
                </Text>
                <Text style={[styles.emptyDesc, { color: ui.muted }]}>
                  Thêm giao dịch thu hoặc chi để theo dõi tài chính nhóm.
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const isIncome = item.categoryType === "income";
              const categoryColor = normalizeColor(
                item.categoryColor,
                isIncome ? GREEN : "#F97316",
              );
              const categoryIcon = normalizeIcon(
                item.categoryIcon,
                isIncome ? "cash-outline" : "cart-outline",
              );

              return (
                <View
                  style={[
                    styles.txCard,
                    { backgroundColor: ui.card, borderColor: ui.border },
                    shadow,
                  ]}
                >
                  <IconBubble
                    icon={categoryIcon}
                    color={categoryColor}
                    size={48}
                  />

                  <View style={{ flex: 1 }}>
                    <View style={styles.txTop}>
                      <Text
                        style={[styles.txTitle, { color: ui.text }]}
                        numberOfLines={1}
                      >
                        {item.description ||
                          item.categoryName ||
                          "Giao dịch nhóm"}
                      </Text>

                      <Text
                        style={[
                          styles.amount,
                          { color: isIncome ? GREEN : ui.danger },
                        ]}
                      >
                        {isIncome ? "+" : "-"}
                        {formatMoney(item.amount)}
                      </Text>
                    </View>

                    <View style={styles.metaRow}>
                      <View
                        style={[
                          styles.walletChip,
                          {
                            backgroundColor: item.walletColor
                              ? `${item.walletColor}22`
                              : ui.input,
                          },
                        ]}
                      >
                        <Ionicons
                          name={
                            normalizeIcon(
                              item.walletIcon,
                              "wallet-outline",
                            ) as any
                          }
                          size={12}
                          color={normalizeColor(item.walletColor, GREEN)}
                        />
                        <Text style={[styles.walletText, { color: ui.text }]}>
                          {item.walletName || "Ví nhóm"}
                        </Text>
                      </View>

                      <Text style={[styles.dateText, { color: ui.muted }]}>
                        {formatDate(item.txDate)}
                      </Text>
                    </View>

                    <View style={styles.creatorRow}>
                      <FinAvatar
                        uri={item.createdByAvatarUrl}
                        name={item.createdByName}
                        size={22}
                        bg={ui.input}
                        textColor={GREEN}
                        borderColor={ui.border}
                      />
                      <Text style={[styles.creatorText, { color: ui.muted }]}>
                        {item.createdByName || "Thành viên"}
                      </Text>
                    </View>
                  </View>

                  <Pressable onPress={() => onDelete(item)} hitSlop={8}>
                    <Ionicons
                      name="trash-outline"
                      size={18}
                      color={ui.subtle}
                    />
                  </Pressable>
                </View>
              );
            }}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  heroCard: {
    marginTop: 14,
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
  },
  heroLabel: {
    fontFamily: "Faustina_500Medium",
    fontSize: 12.5,
  },
  heroValue: {
    marginTop: 4,
    fontFamily: "Faustina_700Bold",
    fontSize: 27,
    letterSpacing: -0.4,
  },
  statsRow: {
    marginTop: 14,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  statPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 11.5,
  },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  txCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 13,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  txTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  txTitle: {
    flex: 1,
    fontFamily: "Faustina_700Bold",
    fontSize: 14.5,
  },
  amount: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13.5,
  },
  metaRow: {
    marginTop: 7,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  walletChip: {
    maxWidth: 150,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  walletText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 10.5,
  },
  dateText: {
    fontFamily: "Faustina_400Regular",
    fontSize: 11.5,
  },
  creatorRow: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  creatorText: {
    fontFamily: "Faustina_400Regular",
    fontSize: 11.5,
  },
  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  emptyTitle: {
    marginTop: 14,
    fontFamily: "Faustina_700Bold",
    fontSize: 20,
  },
  emptyDesc: {
    marginTop: 8,
    textAlign: "center",
    fontFamily: "Faustina_400Regular",
    lineHeight: 19,
  },
});
