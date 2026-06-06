// src/screens/HomeScreen.tsx
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useNavigation } from "@react-navigation/native";

import { useTheme } from "../theme/ThemeContext";
import { fetchBudgetByMonth } from "../services/budgets";
import {
  fetchCategories,
  fetchMe,
  fetchTransactions,
  Category,
  Transaction,
} from "../services/dashboard";
import { ICON_BY_KEY } from "../constants/categoryPicker";

const GREEN = "#4EECA5";
const RED = "#EF4444";
const ORANGE = "#F97316";
const BLUE = "#38BDF8";
const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || "";

type Ui = ReturnType<typeof getPalette>;

function getPalette(isDark: boolean) {
  return isDark
    ? {
        bg: "#020617",
        card: "rgba(15,23,42,0.96)",
        card2: "rgba(30,41,59,0.82)",
        input: "rgba(30,41,59,0.92)",
        text: "rgba(248,250,252,0.98)",
        muted: "rgba(148,163,184,0.86)",
        border: "rgba(148,163,184,0.25)",
        subtle: "rgba(148,163,184,0.55)",
      }
    : {
        bg: "#F3F6F5",
        card: "#FFFFFF",
        card2: "#F8FAFC",
        input: "#EEF3F1",
        text: "#0F172A",
        muted: "rgba(15,23,42,0.58)",
        border: "rgba(15,23,42,0.08)",
        subtle: "rgba(15,23,42,0.36)",
      };
}

const fmt = (n: number) =>
  Math.abs(Number(n || 0)).toLocaleString("vi-VN") + "đ";

function normalizeAvatarUri(src?: string | null) {
  if (!src) return "";
  if (src.startsWith("http://") || src.startsWith("https://")) return src;
  if (src.startsWith("/")) return `${API_BASE_URL}${src}`;
  return src;
}

function initials(name?: string) {
  const s = String(name || "BudgetF").trim();
  return (
    s
      .split(/\s+/)
      .slice(0, 2)
      .map((x) => x[0]?.toUpperCase())
      .join("") || "BF"
  );
}

function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function monthRange(d: Date) {
  return {
    fromDate: ymd(new Date(d.getFullYear(), d.getMonth(), 1)),
    toDate: ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0)),
  };
}
function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function txBelongsToMonth(t: any, key: string) {
  const d = txDate(t);
  return d.startsWith(key);
}
function monthName(d: Date) {
  return `Tháng ${d.getMonth() + 1}/${d.getFullYear()}`;
}

function iconText(raw?: string | null) {
  if (!raw) return "💸";
  if ((ICON_BY_KEY as any)[raw])
    return String((ICON_BY_KEY as any)[raw]).replace(/\uFE0F/g, "");
  return /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(String(raw))
    ? String(raw).replace(/\uFE0F/g, "")
    : "💸";
}

function txType(t: any): "income" | "expense" {
  const s = String(t?.type ?? t?.category_type ?? "").toLowerCase();
  if (s === "income" || s === "thu") return "income";
  return "expense";
}

function txDate(t: any) {
  return String(
    t?.date ?? t?.transactionDate ?? t?.transaction_date ?? t?.createdAt ?? "",
  ).slice(0, 10);
}

export default function HomeScreen() {
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getPalette(isDark), [isDark]);
  const shadow = isDark ? styles.darkShadow : styles.shadow;

  const [month, setMonth] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [me, setMe] = useState<any>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [budget, setBudget] = useState<any>(null);
  const budgetLimit = Number(budget?.limitAmount ?? 0);
  const expenseTotal = useMemo(
    () =>
      (txs || [])
        .filter((t: any) => txType(t) === "expense")
        .reduce((sum, t: any) => sum + Math.abs(Number(t.amount || 0)), 0),
    [txs],
  );
  const budgetSpent = Number(budget?.spentThisMonth ?? expenseTotal ?? 0);

  const budgetPercent =
    budgetLimit > 0 ? Math.min((budgetSpent / budgetLimit) * 100, 100) : 0;

  const hasBudget = !!budget && budgetLimit > 0;
  const selectedMonthKey = useMemo(() => monthKey(month), [month]);
  const [q, setQ] = useState("");

  const { fromDate, toDate } = useMemo(() => monthRange(month), [month]);

  const catMap = useMemo(() => {
    const m = new Map<any, any>();
    categories.forEach((c: any) => m.set(c.id, c));
    return m;
  }, [categories]);

  const load = useCallback(async () => {
    try {
      setLoading(true);

      const [u, cats, b, list] = await Promise.all([
        fetchMe().catch(() => null),
        fetchCategories().catch(() => []),
        fetchBudgetByMonth(selectedMonthKey).catch(() => null),
        fetchTransactions({
          fromDate,
          toDate,
          startDate: fromDate,
          endDate: toDate,
        } as any).catch(() => []),
      ]);

      const rawTxs = Array.isArray(list) ? list : [];

      const monthTxs = rawTxs.filter((t: any) =>
        txBelongsToMonth(t, selectedMonthKey),
      );

      setMe(u);
      setCategories(Array.isArray(cats) ? cats : []);
      setTxs(monthTxs);
      setBudget(b);
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate, selectedMonthKey]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const computed = useMemo(() => {
    const list = (txs || []).map((t: any) => ({
      ...t,
      _type: txType(t),
      _abs: Math.abs(Number(t.amount || 0)),
    }));

    const income = list
      .filter((x) => x._type === "income")
      .reduce((s, x) => s + x._abs, 0);
    const expense = list
      .filter((x) => x._type === "expense")
      .reduce((s, x) => s + x._abs, 0);
    const balance = income - expense;

    const keyword = q.trim().toLowerCase();
    const filtered = !keyword
      ? list
      : list.filter((t: any) => {
          const c = catMap.get(t.categoryId ?? t.category_id);
          return `${t.description ?? t.note ?? ""} ${t.categoryName ?? c?.name ?? ""}`
            .toLowerCase()
            .includes(keyword);
        });

    const limit = Number(budget?.limitAmount || 0);
    const pct = limit > 0 ? Math.min((expense / limit) * 100, 100) : 0;

    return { list, filtered, income, expense, balance, limit, pct };
  }, [txs, q, catMap, budget]);

  const displayName = me?.fullName ?? me?.user_name ?? me?.name ?? "BudgetF";
  const avatar = normalizeAvatarUri(
    me?.avatarUrl ?? me?.avatar_url ?? me?.avatar ?? "",
  );

  return (
    <View style={[styles.root, { backgroundColor: ui.bg }]}>
      <View style={{ height: insets.top, backgroundColor: ui.bg }} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 10,
          paddingBottom: insets.bottom + 92,
        }}
      >
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.greeting, { color: ui.muted }]}>
              Xin chào,
            </Text>
            <Text style={[styles.name, { color: ui.text }]} numberOfLines={1}>
              {displayName}
            </Text>
          </View>

          <View
            style={[
              styles.avatar,
              { borderColor: ui.border, backgroundColor: ui.card },
            ]}
          >
            {avatar ? (
              <Image source={{ uri: avatar }} style={styles.avatarImg} />
            ) : (
              <Text style={styles.avatarText}>{initials(displayName)}</Text>
            )}
          </View>
        </View>

        <LinearGradient
          colors={
            isDark
              ? ["#0F766E", "#064E3B", "#020617"]
              : ["#4EECA5", "#22C55E", "#0F766E"]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.heroCard, shadow]}
        >
          <View style={styles.heroTop}>
            <View>
              <Text style={styles.heroLabel}>Số dư {monthName(month)}</Text>
              <Text style={styles.heroAmount}>
                {computed.balance >= 0 ? "+" : "-"}
                {fmt(computed.balance)}
              </Text>
            </View>

            <Pressable
              onPress={() => nav.navigate("AddTransaction")}
              style={styles.heroBtn}
            >
              <Ionicons name="add" size={20} color="#063B2B" />
            </Pressable>
          </View>

          <View style={styles.heroStats}>
            <MiniStat
              label="Thu nhập"
              value={`+${fmt(computed.income)}`}
              icon="trending-up-outline"
            />
            <MiniStat
              label="Chi tiêu"
              value={`-${fmt(computed.expense)}`}
              icon="trending-down-outline"
            />
          </View>
        </LinearGradient>

        <View style={styles.monthBar}>
          <Pressable
            onPress={() =>
              setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))
            }
            style={[
              styles.monthBtn,
              { backgroundColor: ui.card, borderColor: ui.border },
              shadow,
            ]}
          >
            <Ionicons name="chevron-back" size={18} color={ui.text} />
          </Pressable>

          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={[styles.monthTitle, { color: ui.text }]}>
              {monthName(month)}
            </Text>
            <Text style={[styles.monthSub, { color: ui.muted }]}>
              Tổng quan tài chính cá nhân
            </Text>
          </View>

          <Pressable
            onPress={() =>
              setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))
            }
            style={[
              styles.monthBtn,
              { backgroundColor: ui.card, borderColor: ui.border },
              shadow,
            ]}
          >
            <Ionicons name="chevron-forward" size={18} color={ui.text} />
          </Pressable>
        </View>

        <View style={styles.grid}>
          <StatCard
            label="Thu"
            value={fmt(computed.income)}
            color={GREEN}
            icon="arrow-down-circle-outline"
            ui={ui}
            shadow={shadow}
          />
          <StatCard
            label="Chi"
            value={fmt(computed.expense)}
            color={RED}
            icon="arrow-up-circle-outline"
            ui={ui}
            shadow={shadow}
          />
        </View>

        <View
          style={[
            styles.budgetCard,
            { backgroundColor: ui.card, borderColor: ui.border },
            shadow,
          ]}
        >
          <View style={styles.rowBetween}>
            <View>
              <Text style={[styles.cardTitle, { color: ui.text }]}>
                Ngân sách tháng
              </Text>
              <Text style={[styles.cardDesc, { color: ui.muted }]}>
                {computed.limit > 0
                  ? `Đã dùng ${computed.pct.toFixed(0)}% của ${fmt(computed.limit)}`
                  : "Bạn chưa thiết lập ngân sách"}
              </Text>
            </View>

            <Pressable
              onPress={() =>
                nav.navigate(
                  "SettingsTab" as never,
                  { screen: "BudgetMonth" } as never,
                )
              }
              style={[styles.smallPill, { backgroundColor: `${GREEN}20` }]}
            >
              <Ionicons name="settings-outline" size={14} color={GREEN} />
              <Text style={[styles.smallPillText, { color: GREEN }]}>
                Cài đặt
              </Text>
            </Pressable>
          </View>

          <View style={[styles.track, { backgroundColor: ui.input }]}>
            <View
              style={[
                styles.progress,
                {
                  width: `${computed.pct}%` as any,
                  backgroundColor:
                    computed.pct >= 100
                      ? RED
                      : computed.pct >= 80
                        ? ORANGE
                        : GREEN,
                },
              ]}
            />
          </View>
        </View>

        <View style={styles.sectionHead}>
          <Text style={[styles.sectionTitle, { color: ui.text }]}>
            Giao dịch gần đây
          </Text>
          <Pressable onPress={() => nav.navigate("TransactionTrash")}>
            <Text style={[styles.link, { color: GREEN }]}>Thùng rác</Text>
          </Pressable>
        </View>

        <View
          style={[
            styles.search,
            { backgroundColor: ui.card, borderColor: ui.border },
            shadow,
          ]}
        >
          <Ionicons name="search-outline" size={17} color={ui.muted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Tìm giao dịch..."
            placeholderTextColor={ui.muted}
            style={[styles.searchInput, { color: ui.text }]}
          />
        </View>

        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={GREEN} />
            <Text style={[styles.emptyText, { color: ui.muted }]}>
              Đang tải dữ liệu...
            </Text>
          </View>
        ) : computed.filtered.length === 0 ? (
          <EmptyState ui={ui} />
        ) : (
          <View style={{ gap: 10 }}>
            {computed.filtered.slice(0, 12).map((t: any) => {
              const isIncome = t._type === "income";
              const cat = catMap.get(t.categoryId ?? t.category_id);
              const color = isIncome ? GREEN : RED;
              return (
                <Pressable
                  key={String(t.id ?? t.transaction_id)}
                  onPress={() => nav.navigate("EditTransaction", { tx: t })}
                  style={[
                    styles.txCard,
                    { backgroundColor: ui.card, borderColor: ui.border },
                    shadow,
                  ]}
                >
                  <View
                    style={[styles.txIcon, { backgroundColor: `${color}18` }]}
                  >
                    <Text style={styles.txEmoji}>
                      {iconText(t.categoryIcon ?? cat?.icon)}
                    </Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text
                      style={[styles.txTitle, { color: ui.text }]}
                      numberOfLines={1}
                    >
                      {t.description ||
                        t.note ||
                        t.categoryName ||
                        cat?.name ||
                        "Giao dịch"}
                    </Text>
                    <Text
                      style={[styles.txSub, { color: ui.muted }]}
                      numberOfLines={1}
                    >
                      {t.categoryName || cat?.name || "Khác"} • {txDate(t)}
                    </Text>
                  </View>

                  <Text style={[styles.txAmount, { color }]}>
                    {isIncome ? "+" : "-"}
                    {fmt(t._abs)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function MiniStat({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: any;
}) {
  return (
    <View style={styles.miniStat}>
      <Ionicons name={icon} size={15} color="rgba(6,59,43,0.74)" />
      <View>
        <Text style={styles.miniLabel}>{label}</Text>
        <Text style={styles.miniValue}>{value}</Text>
      </View>
    </View>
  );
}

function StatCard({
  label,
  value,
  color,
  icon,
  ui,
  shadow,
}: {
  label: string;
  value: string;
  color: string;
  icon: any;
  ui: Ui;
  shadow: any;
}) {
  return (
    <View
      style={[
        styles.statCard,
        { backgroundColor: ui.card, borderColor: ui.border },
        shadow,
      ]}
    >
      <View style={[styles.statIcon, { backgroundColor: `${color}18` }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <Text style={[styles.statLabel, { color: ui.muted }]}>{label}</Text>
      <Text style={[styles.statValue, { color: ui.text }]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function EmptyState({ ui }: { ui: Ui }) {
  return (
    <View
      style={[
        styles.empty,
        { backgroundColor: ui.card, borderColor: ui.border },
      ]}
    >
      <Ionicons name="receipt-outline" size={44} color={GREEN} />
      <Text style={[styles.emptyTitle, { color: ui.text }]}>
        Chưa có giao dịch
      </Text>
      <Text style={[styles.emptyText, { color: ui.muted }]}>
        Thêm giao dịch đầu tiên để xem tổng quan tháng này.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  greeting: { fontFamily: "Faustina_500Medium", fontSize: 13 },
  name: {
    marginTop: 2,
    fontFamily: "Faustina_700Bold",
    fontSize: 27,
    letterSpacing: -0.6,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImg: { width: "100%", height: "100%" },
  avatarText: { fontFamily: "Faustina_700Bold", color: GREEN, fontSize: 15 },
  heroCard: { marginTop: 18, borderRadius: 30, padding: 18 },
  heroTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  heroLabel: {
    fontFamily: "Faustina_600SemiBold",
    fontSize: 13,
    color: "rgba(6,59,43,0.76)",
  },
  heroAmount: {
    marginTop: 5,
    fontFamily: "Faustina_700Bold",
    fontSize: 34,
    color: "#063B2B",
    letterSpacing: -0.8,
  },
  heroBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(255,255,255,0.52)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroStats: { marginTop: 18, flexDirection: "row", gap: 10 },
  miniStat: {
    flex: 1,
    borderRadius: 20,
    padding: 12,
    backgroundColor: "rgba(255,255,255,0.38)",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  miniLabel: {
    fontFamily: "Faustina_500Medium",
    fontSize: 11.5,
    color: "rgba(6,59,43,0.72)",
  },
  miniValue: {
    marginTop: 1,
    fontFamily: "Faustina_700Bold",
    fontSize: 13.5,
    color: "#063B2B",
  },
  monthBar: {
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  monthBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  monthTitle: { fontFamily: "Faustina_700Bold", fontSize: 16 },
  monthSub: { marginTop: 2, fontFamily: "Faustina_400Regular", fontSize: 11.5 },
  grid: { marginTop: 14, flexDirection: "row", gap: 12 },
  statCard: { flex: 1, borderRadius: 24, borderWidth: 1, padding: 14 },
  statIcon: {
    width: 38,
    height: 38,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  statLabel: { marginTop: 10, fontFamily: "Faustina_500Medium", fontSize: 12 },
  statValue: { marginTop: 2, fontFamily: "Faustina_700Bold", fontSize: 18 },
  budgetCard: { marginTop: 14, borderRadius: 24, borderWidth: 1, padding: 15 },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  cardTitle: { fontFamily: "Faustina_700Bold", fontSize: 16 },
  cardDesc: { marginTop: 3, fontFamily: "Faustina_400Regular", fontSize: 12.5 },
  smallPill: {
    height: 32,
    borderRadius: 16,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  smallPillText: { fontFamily: "Faustina_700Bold", fontSize: 11.5 },
  track: { marginTop: 14, height: 9, borderRadius: 999, overflow: "hidden" },
  progress: { height: "100%", borderRadius: 999 },
  sectionHead: {
    marginTop: 20,
    marginBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: { fontFamily: "Faustina_700Bold", fontSize: 18 },
  link: { fontFamily: "Faustina_700Bold", fontSize: 12.5 },
  search: {
    marginBottom: 12,
    height: 46,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  searchInput: { flex: 1, fontFamily: "Faustina_600SemiBold", fontSize: 13 },
  loading: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 34,
  },
  txCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  txIcon: {
    width: 44,
    height: 44,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  txEmoji: { fontSize: 22 },
  txTitle: { fontFamily: "Faustina_700Bold", fontSize: 14.5 },
  txSub: { marginTop: 3, fontFamily: "Faustina_400Regular", fontSize: 12 },
  txAmount: { fontFamily: "Faustina_700Bold", fontSize: 14.5 },
  empty: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    alignItems: "center",
  },
  emptyTitle: { marginTop: 10, fontFamily: "Faustina_700Bold", fontSize: 17 },
  emptyText: {
    marginTop: 5,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
    textAlign: "center",
  },
  shadow: {
    shadowColor: "#0F172A",
    shadowOpacity: 0.09,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 9 },
    elevation: 3,
  },
  darkShadow: {
    shadowColor: "#000",
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
});
