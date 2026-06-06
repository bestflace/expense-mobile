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
} from "./groupUi";
import {
  deleteGroupBudget,
  getGroupBudgets,
  getGroupBudgetUsage,
  GroupBudget,
  GroupBudgetUsage,
} from "../../services/groupFinance";

type Rt = RouteProp<GroupStackParamList, "GroupBudgets">;

function formatMoney(value?: number | null) {
  return Number(value || 0).toLocaleString("vi-VN") + " đ";
}

function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonthLabel(value: string) {
  const [year, month] = value.split("-");
  return `Tháng ${month}/${year}`;
}

function getBudgetStatus(
  usagePercent: number,
  threshold: number,
): "safe" | "warning" | "exceeded" {
  if (usagePercent >= 100) return "exceeded";
  if (usagePercent >= threshold) return "warning";
  return "safe";
}

function getStatusMeta(status: "safe" | "warning" | "exceeded", ui: any) {
  if (status === "exceeded") {
    return {
      label: "Vượt mức",
      color: ui.danger,
      icon: "alert-circle-outline" as const,
    };
  }

  if (status === "warning") {
    return {
      label: "Sắp vượt",
      color: ui.warning,
      icon: "warning-outline" as const,
    };
  }

  return {
    label: "An toàn",
    color: GREEN,
    icon: "checkmark-circle-outline" as const,
  };
}

export default function GroupBudgetsScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<Rt>();
  const insets = useSafeAreaInsets();

  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getGroupUi(isDark), [isDark]);
  const shadow = getShadow(isDark);

  const { groupId, groupName, myRole } = route.params;
  const isOwner = myRole === "owner";

  const [budgets, setBudgets] = useState<GroupBudget[]>([]);
  const [usage, setUsage] = useState<GroupBudgetUsage[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth());

  const load = useCallback(async () => {
    try {
      setLoading(true);

      const [budgetData, usageData] = await Promise.all([
        getGroupBudgets(groupId, { month: selectedMonth }),
        getGroupBudgetUsage(groupId, { month: selectedMonth }),
      ]);

      setBudgets(Array.isArray(budgetData) ? budgetData : []);
      setUsage(Array.isArray(usageData) ? usageData : []);
    } catch (e) {
      Toast.show({
        type: "error",
        text1: getErrMsg(e),
      });
    } finally {
      setLoading(false);
    }
  }, [groupId, selectedMonth]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const changeMonth = (step: number) => {
    const [year, month] = selectedMonth.split("-").map(Number);
    const next = new Date(year, month - 1 + step, 1);

    const nextMonth = `${next.getFullYear()}-${String(
      next.getMonth() + 1,
    ).padStart(2, "0")}`;

    setSelectedMonth(nextMonth);
  };

  const getUsage = (budgetId: number) => usage.find((x) => x.id === budgetId);

  const onDelete = (budget: GroupBudget) => {
    Alert.alert(
      "Xóa ngân sách",
      "Bạn có chắc muốn xóa ngân sách này? Hành động này không xóa giao dịch, chỉ xóa hạn mức theo dõi.",
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Xóa",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteGroupBudget(groupId, budget.id);
              Toast.show({
                type: "success",
                text1: "Đã xóa ngân sách",
              });
              load();
            } catch (e) {
              Toast.show({
                type: "error",
                text1: getErrMsg(e),
              });
            }
          },
        },
      ],
    );
  };

  const totalLimit = budgets.reduce(
    (sum, item) => sum + Number(item.limitAmount || 0),
    0,
  );

  const totalSpent = usage.reduce(
    (sum, item) => sum + Number(item.spentAmount || 0),
    0,
  );

  const totalPercent =
    totalLimit > 0 ? Math.min((totalSpent / totalLimit) * 100, 100) : 0;

  const exceededCount = usage.filter((item) => {
    const budget = budgets.find((b) => b.id === item.id);
    const threshold = Number(budget?.alertThreshold || 80);
    const percent = Number(item.usagePercent || 0);
    return getBudgetStatus(percent, threshold) === "exceeded";
  }).length;

  const warningCount = usage.filter((item) => {
    const budget = budgets.find((b) => b.id === item.id);
    const threshold = Number(budget?.alertThreshold || 80);
    const percent = Number(item.usagePercent || 0);
    return getBudgetStatus(percent, threshold) === "warning";
  }).length;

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
              Ngân sách nhóm
            </Text>
            <Text
              style={[commonStyles.h2, { color: ui.muted }]}
              numberOfLines={1}
            >
              {groupName || "Theo dõi hạn mức chi tiêu chung"}
            </Text>
          </View>

          {isOwner && (
            <Pressable
              onPress={() =>
                nav.navigate("CreateGroupBudget", {
                  groupId,
                  defaultMonth: selectedMonth,
                })
              }
              style={[styles.addBtn, { backgroundColor: GREEN }]}
            >
              <Ionicons name="add" size={20} color="#063B2B" />
            </Pressable>
          )}
        </View>

        <View
          style={[
            styles.heroCard,
            { backgroundColor: ui.card, borderColor: ui.border },
            shadow,
          ]}
        >
          <View style={styles.heroTop}>
            <View style={styles.heroIcon}>
              <Ionicons name="pie-chart-outline" size={26} color="#063B2B" />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={[styles.heroLabel, { color: ui.muted }]}>
                Tổng chi trong tháng
              </Text>
              <Text style={[styles.heroValue, { color: ui.text }]}>
                {formatMoney(totalSpent)}
              </Text>
              <Text style={[styles.heroSub, { color: ui.muted }]}>
                Hạn mức tổng: {formatMoney(totalLimit)}
              </Text>
            </View>
          </View>

          <View style={[styles.heroTrack, { backgroundColor: ui.input }]}>
            <View
              style={[
                styles.heroProgress,
                {
                  width: `${totalPercent}%`,
                  backgroundColor:
                    totalPercent >= 100
                      ? ui.danger
                      : totalPercent >= 80
                        ? ui.warning
                        : GREEN,
                },
              ]}
            />
          </View>

          <View style={styles.heroFooter}>
            <Text style={[styles.heroFooterText, { color: ui.muted }]}>
              Đã dùng{" "}
              {totalLimit > 0
                ? ((totalSpent / totalLimit) * 100).toFixed(1)
                : "0.0"}
              %
            </Text>

            <Text style={[styles.heroFooterText, { color: ui.muted }]}>
              {budgets.length} ngân sách
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.monthBar,
            { backgroundColor: ui.card, borderColor: ui.border },
            shadow,
          ]}
        >
          <Pressable onPress={() => changeMonth(-1)} style={styles.monthBtn}>
            <Ionicons name="chevron-back" size={18} color={ui.text} />
          </Pressable>

          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={[styles.monthLabel, { color: ui.text }]}>
              {formatMonthLabel(selectedMonth)}
            </Text>
            <Text style={[styles.monthHint, { color: ui.muted }]}>
              Chỉ hiển thị ngân sách của tháng này
            </Text>
          </View>

          <Pressable onPress={() => changeMonth(1)} style={styles.monthBtn}>
            <Ionicons name="chevron-forward" size={18} color={ui.text} />
          </Pressable>
        </View>

        <View style={styles.summaryRow}>
          <SummaryBox
            label="Hạn mức"
            value={formatMoney(totalLimit)}
            icon="wallet-outline"
            color={GREEN}
            ui={ui}
            shadow={shadow}
          />

          <SummaryBox
            label="Cảnh báo"
            value={`${warningCount + exceededCount}`}
            icon="warning-outline"
            color={warningCount + exceededCount > 0 ? ui.warning : GREEN}
            ui={ui}
            shadow={shadow}
          />
        </View>

        <Text style={[commonStyles.sectionTitle, { color: ui.text }]}>
          Danh sách ngân sách
        </Text>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={GREEN} />
            <Text style={[styles.loadingText, { color: ui.muted }]}>
              Đang tải ngân sách...
            </Text>
          </View>
        ) : (
          <FlatList
            data={budgets}
            keyExtractor={(item) => String(item.id)}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingBottom: insets.bottom + 90,
              flexGrow: budgets.length === 0 ? 1 : undefined,
            }}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <View
                  style={[
                    styles.emptyIcon,
                    { backgroundColor: ui.card, borderColor: ui.border },
                    shadow,
                  ]}
                >
                  <Ionicons name="pie-chart-outline" size={58} color={GREEN} />
                </View>

                <Text style={[styles.emptyTitle, { color: ui.text }]}>
                  Chưa có ngân sách
                </Text>

                <Text style={[styles.emptyDesc, { color: ui.muted }]}>
                  Tạo ngân sách theo tháng để kiểm soát chi tiêu chung của nhóm.
                </Text>

                {isOwner && (
                  <Pressable
                    onPress={() =>
                      nav.navigate("CreateGroupBudget", {
                        groupId,
                        defaultMonth: selectedMonth,
                      })
                    }
                    style={[
                      commonStyles.primaryBtn,
                      {
                        marginTop: 18,
                        paddingHorizontal: 22,
                        backgroundColor: GREEN,
                      },
                    ]}
                  >
                    <Ionicons name="add" size={18} color="#063B2B" />
                    <Text style={commonStyles.primaryBtnText}>
                      Tạo ngân sách
                    </Text>
                  </Pressable>
                )}
              </View>
            }
            renderItem={({ item }) => {
              const itemUsage = getUsage(item.id);
              const usagePercent = Number(itemUsage?.usagePercent || 0);
              const percent = Math.min(usagePercent, 100);
              const status = getBudgetStatus(
                usagePercent,
                Number(item.alertThreshold || 80),
              );
              const meta = getStatusMeta(status, ui);

              return (
                <View
                  style={[
                    styles.budgetCard,
                    {
                      backgroundColor: ui.card,
                      borderColor:
                        status === "safe" ? ui.border : `${meta.color}66`,
                    },
                    shadow,
                  ]}
                >
                  <View style={styles.cardTop}>
                    <View
                      style={[
                        styles.iconBox,
                        {
                          backgroundColor: `${meta.color}18`,
                          borderColor: `${meta.color}36`,
                        },
                      ]}
                    >
                      <Ionicons
                        name="pie-chart-outline"
                        size={22}
                        color={meta.color}
                      />
                    </View>

                    <View style={{ flex: 1 }}>
                      <View style={styles.cardTitleRow}>
                        <Text
                          style={[styles.cardTitle, { color: ui.text }]}
                          numberOfLines={1}
                        >
                          {item.categoryName || "Ngân sách tổng"}
                        </Text>

                        <View
                          style={[
                            styles.statusPill,
                            { backgroundColor: `${meta.color}18` },
                          ]}
                        >
                          <Ionicons
                            name={meta.icon}
                            size={12}
                            color={meta.color}
                          />
                          <Text
                            style={[styles.statusText, { color: meta.color }]}
                          >
                            {meta.label}
                          </Text>
                        </View>
                      </View>

                      <Text
                        style={[styles.cardSub, { color: ui.muted }]}
                        numberOfLines={1}
                      >
                        {item.walletName || "Tất cả ví"} • Ngưỡng{" "}
                        {item.alertThreshold}%
                      </Text>
                    </View>

                    {isOwner && (
                      <View style={styles.cardActions}>
                        <Pressable
                          onPress={() =>
                            nav.navigate("EditGroupBudget", {
                              groupId,
                              budgetId: item.id,
                              initialBudget: {
                                month: String(item.month || "").slice(0, 7),
                                limitAmount: Number(item.limitAmount || 0),
                                alertThreshold: Number(
                                  item.alertThreshold || 80,
                                ),
                                categoryName: item.categoryName,
                                walletName: item.walletName,
                              },
                            })
                          }
                          style={[
                            styles.actionBtn,
                            { backgroundColor: "rgba(78,236,165,0.16)" },
                          ]}
                        >
                          <Ionicons
                            name="create-outline"
                            size={17}
                            color={GREEN}
                          />
                        </Pressable>

                        <Pressable
                          onPress={() => onDelete(item)}
                          style={[
                            styles.actionBtn,
                            { backgroundColor: "rgba(239,68,68,0.12)" },
                          ]}
                        >
                          <Ionicons
                            name="trash-outline"
                            size={17}
                            color={ui.danger}
                          />
                        </Pressable>
                      </View>
                    )}
                  </View>

                  <View style={styles.moneyRow}>
                    <Text style={[styles.spent, { color: ui.text }]}>
                      {formatMoney(itemUsage?.spentAmount || 0)}
                    </Text>
                    <Text style={[styles.limit, { color: ui.muted }]}>
                      / {formatMoney(item.limitAmount)}
                    </Text>
                  </View>

                  <View style={[styles.track, { backgroundColor: ui.input }]}>
                    <View
                      style={[
                        styles.progress,
                        {
                          width: `${percent}%`,
                          backgroundColor: meta.color,
                        },
                      ]}
                    />
                  </View>

                  <View style={styles.cardFooter}>
                    <Text style={[styles.percentText, { color: ui.muted }]}>
                      Đã dùng {usagePercent.toFixed(1)}%
                    </Text>

                    <Text style={[styles.percentText, { color: ui.muted }]}>
                      Còn lại{" "}
                      {formatMoney(
                        Math.max(
                          Number(item.limitAmount || 0) -
                            Number(itemUsage?.spentAmount || 0),
                          0,
                        ),
                      )}
                    </Text>
                  </View>
                </View>
              );
            }}
          />
        )}
      </View>
    </View>
  );
}

function SummaryBox({
  label,
  value,
  icon,
  color,
  ui,
  shadow,
}: {
  label: string;
  value: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  color: string;
  ui: any;
  shadow: any;
}) {
  return (
    <View
      style={[
        styles.sumBox,
        { backgroundColor: ui.card, borderColor: ui.border },
        shadow,
      ]}
    >
      <View style={[styles.sumIcon, { backgroundColor: `${color}18` }]}>
        <Ionicons name={icon} size={16} color={color} />
      </View>

      <View style={{ flex: 1 }}>
        <Text style={[styles.sumLabel, { color: ui.muted }]}>{label}</Text>
        <Text style={[styles.sumValue, { color: ui.text }]} numberOfLines={1}>
          {value}
        </Text>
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
    borderRadius: 26,
    borderWidth: 1,
    padding: 16,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: 22,
    backgroundColor: GREEN,
    alignItems: "center",
    justifyContent: "center",
  },
  heroLabel: {
    fontFamily: "Faustina_500Medium",
    fontSize: 12.5,
  },
  heroValue: {
    marginTop: 3,
    fontFamily: "Faustina_700Bold",
    fontSize: 25,
    letterSpacing: -0.5,
  },
  heroSub: {
    marginTop: 3,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
  },
  heroTrack: {
    marginTop: 14,
    height: 9,
    borderRadius: 999,
    overflow: "hidden",
  },
  heroProgress: {
    height: "100%",
    borderRadius: 999,
  },
  heroFooter: {
    marginTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  heroFooterText: {
    fontFamily: "Faustina_400Regular",
    fontSize: 12,
  },
  monthBar: {
    marginTop: 14,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  monthBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  monthLabel: {
    fontFamily: "Faustina_700Bold",
    fontSize: 15,
  },
  monthHint: {
    marginTop: 2,
    fontFamily: "Faustina_400Regular",
    fontSize: 11.5,
  },
  summaryRow: {
    marginTop: 12,
    flexDirection: "row",
    gap: 12,
  },
  sumBox: {
    flex: 1,
    borderRadius: 20,
    borderWidth: 1,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  sumIcon: {
    width: 34,
    height: 34,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  sumLabel: {
    fontFamily: "Faustina_500Medium",
    fontSize: 11.5,
  },
  sumValue: {
    marginTop: 2,
    fontFamily: "Faustina_700Bold",
    fontSize: 13.5,
  },
  center: {
    flex: 1,
    minHeight: 320,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    marginTop: 10,
    fontFamily: "Faustina_500Medium",
    fontSize: 13,
  },
  budgetCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 14,
    marginBottom: 11,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardTitle: {
    flex: 1,
    fontFamily: "Faustina_700Bold",
    fontSize: 15.5,
  },
  cardSub: {
    marginTop: 4,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  statusText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 10.5,
  },
  cardActions: {
    alignItems: "center",
    gap: 8,
  },
  actionBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  moneyRow: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "baseline",
  },
  spent: {
    fontFamily: "Faustina_700Bold",
    fontSize: 19,
  },
  limit: {
    marginLeft: 4,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
  },
  track: {
    marginTop: 10,
    height: 8,
    borderRadius: 999,
    overflow: "hidden",
  },
  progress: {
    height: "100%",
    borderRadius: 999,
  },
  cardFooter: {
    marginTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  percentText: {
    fontFamily: "Faustina_400Regular",
    fontSize: 12,
  },
  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  emptyIcon: {
    width: 92,
    height: 92,
    borderRadius: 32,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    marginTop: 16,
    fontFamily: "Faustina_700Bold",
    fontSize: 21,
  },
  emptyDesc: {
    marginTop: 8,
    textAlign: "center",
    fontFamily: "Faustina_400Regular",
    fontSize: 13,
    lineHeight: 19,
  },
});
