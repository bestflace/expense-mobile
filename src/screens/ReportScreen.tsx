// src/screens/ReportScreen.tsx
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { PieChart } from "react-native-gifted-charts";
import * as Sharing from "expo-sharing";
import * as FileSystem from "expo-file-system";
import { Ionicons } from "@expo/vector-icons";

import { fetchMe, Me } from "../services/profile";
import { fetchAllCategories, Category } from "../services/categories";
import {
  fetchAllTransactions,
  Transaction,
  TxType,
} from "../services/transactions";
import { fetchMyWallets, Wallet } from "../services/wallets";

// ⭐ Dùng ThemeContext thay vì useColorScheme
import { useTheme } from "../theme/ThemeContext";

/** ========= Types ========= */
type SelectOption = { label: string; value: string };

type DerivedTx = Transaction & {
  type?: TxType;
  leafCategory?: Category;
  groupCategory?: Category;
};

/** ========= Fonts ========= */
const FONT_REG = "Faustina_400Regular";
const FONT_SEMI = "Faustina_600SemiBold";
const FONT_BOLD = "Faustina_700Bold";

/** ========= Helpers ========= */
const VND = (n: number) => `${Math.round(n).toLocaleString("vi-VN")}₫`;

function parseDateSafe(s?: string) {
  if (!s) return new Date(0);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const d = new Date(s);
  return isNaN(d.getTime()) ? new Date(0) : d;
}
const getYear = (d: string) => parseDateSafe(d).getFullYear();
const getMonth = (d: string) => parseDateSafe(d).getMonth() + 1;

function fmtYAxisCompact(n: number) {
  if (!Number.isFinite(n)) return "";
  if (n >= 1_000_000_000) return `${Math.round(n / 1_000_000_000)}T`;
  if (n >= 1_000_000) return `${Math.round(n / 1_000_000)}Tr`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return `${Math.round(n)}`;
}

function normalizeType(raw: any): TxType | undefined {
  if (!raw) return undefined;
  const s = String(raw).toLowerCase();
  if (s === "income" || s === "thu" || s === "in") return "income";
  if (s === "expense" || s === "chi" || s === "out") return "expense";
  if (s === "1") return "income";
  if (s === "0") return "expense";
  return undefined;
}

/** ========= Options ========= */
const monthOptions: SelectOption[] = [
  { label: "Cả năm", value: "0" },
  ...Array.from({ length: 12 }, (_, i) => ({
    label: `Tháng ${i + 1}`,
    value: String(i + 1),
  })),
];

const typeOptions: SelectOption[] = [
  { label: "Tất cả", value: "all" },
  { label: "Chi tiêu", value: "expense" },
  { label: "Thu nhập", value: "income" },
];

/** ========= UI ========= */
function Chip({
  label,
  icon,
  onPress,
  active,
}: {
  label: string;
  icon?: any;
  onPress: () => void;
  active?: boolean;
}) {
  const { mode } = useTheme();
  const isDark = mode === "dark";

  const baseBg = isDark ? "rgba(15,23,42,0.9)" : "#FFFFFF";
  const baseBorder = isDark ? "rgba(148,163,184,0.5)" : "rgba(2,6,23,0.08)";
  const activeBg = isDark ? "rgba(52,211,153,0.20)" : "rgba(52,211,153,0.16)";
  const activeBorder = isDark
    ? "rgba(52,211,153,0.65)"
    : "rgba(52,211,153,0.40)";

  const textColor = isDark ? "#E5E7EB" : "#334155";
  const activeTextColor = isDark ? "#ECFDF5" : "#052E1B";
  const chevColor = isDark ? "#9CA3AF" : "#94A3B8";
  const iconColor = active ? "#052E1B" : isDark ? "#E5E7EB" : "#64748B";

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: baseBg,
          borderColor: baseBorder,
          opacity: pressed ? 0.9 : 1,
        },
        active && {
          backgroundColor: activeBg,
          borderColor: activeBorder,
        },
      ]}
    >
      {icon ? <Ionicons name={icon} size={16} color={iconColor} /> : null}
      <Text
        style={[
          styles.chipText,
          { color: active ? activeTextColor : textColor },
        ]}
      >
        {label}
      </Text>
      <Text style={[styles.chipChev, { color: chevColor }]}>▾</Text>
    </Pressable>
  );
}

function SectionTitle({ title }: { title: string }) {
  const { mode } = useTheme();
  const isDark = mode === "dark";
  const color = isDark ? "#E2E8F0" : "#0B1220";

  return (
    <View style={{ marginTop: 16, marginBottom: 10 }}>
      <Text style={[styles.sectionTitle, { color }]}>{title}</Text>
    </View>
  );
}

function PieLegendMini({
  items,
  total,
}: {
  items: { label: string; value: number; color: string; icon?: string }[];
  total: number;
}) {
  const { mode } = useTheme();
  const isDark = mode === "dark";
  const textColor = isDark ? "#E5E7EB" : "#334155";
  const rightColor = isDark ? "#CBD5F5" : "#64748B";

  const top = items.slice(0, 3);
  return (
    <View style={{ marginTop: 10 }}>
      {top.map((it) => {
        const pct = total > 0 ? Math.round((it.value / total) * 100) : 0;
        return (
          <View key={it.label} style={styles.legendRowMini}>
            <View style={[styles.legendDot, { backgroundColor: it.color }]} />
            <Text
              style={[styles.legendMiniText, { color: textColor }]}
              numberOfLines={1}
            >
              {it.icon ? `${it.icon} ` : ""}
              {it.label}
            </Text>
            <Text style={[styles.legendMiniRight, { color: rightColor }]}>
              {pct}% • {VND(it.value)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

/** ========= Monthly Compare Chart ========= */
function MonthlyCompareChartAnimated({
  year,
  income,
  expense,
}: {
  year: number;
  income: number[];
  expense: number[];
}) {
  const { mode } = useTheme();
  const isDark = mode === "dark";
  const axisColor = isDark ? "#94A3B8" : "#64748B";
  const gridColor = isDark ? "rgba(51,65,85,0.8)" : "rgba(148,163,184,0.18)";
  const baseLineColor = isDark
    ? "rgba(148,163,184,0.6)"
    : "rgba(148,163,184,0.35)";

  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const CHART_H = 230;
  const LEFT_W = 46;
  const GRID = 5;

  const X_LABEL_H = 20;
  const X_LABEL_GAP = 8;
  const BAR_AREA_H = CHART_H - (X_LABEL_H + X_LABEL_GAP);

  const maxV = useMemo(
    () => Math.max(0, ...income, ...expense),
    [income, expense],
  );

  const niceMax = useMemo(() => {
    const raw = Math.max(1, maxV);
    const pow = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / pow;
    let nice = 1;
    if (norm <= 1) nice = 1;
    else if (norm <= 2) nice = 2;
    else if (norm <= 5) nice = 5;
    else nice = 10;
    return nice * pow;
  }, [maxV]);

  const step = niceMax / (GRID - 1);

  const points = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        label: `T${i + 1}`,
        income: income[i] || 0,
        expense: expense[i] || 0,
      })),
    [income, expense],
  );

  const incAnim = useRef(
    Array.from({ length: 12 }, () => new Animated.Value(0)),
  ).current;
  const expAnim = useRef(
    Array.from({ length: 12 }, () => new Animated.Value(0)),
  ).current;

  useEffect(() => {
    const animations: Animated.CompositeAnimation[] = [];
    points.forEach((p, i) => {
      const incH = p.income <= 0 ? 0 : (p.income / niceMax) * BAR_AREA_H;
      const expH = p.expense <= 0 ? 0 : (p.expense / niceMax) * BAR_AREA_H;

      animations.push(
        Animated.timing(incAnim[i], {
          toValue: incH,
          duration: 520,
          useNativeDriver: false,
        }),
      );
      animations.push(
        Animated.timing(expAnim[i], {
          toValue: expH,
          duration: 520,
          useNativeDriver: false,
        }),
      );
    });

    Animated.stagger(18, animations).start();
  }, [year, points, niceMax, BAR_AREA_H, incAnim, expAnim]);

  const anyData = maxV > 0;
  const TICK_SHIFT = 7;

  return (
    <View style={{ marginTop: 6 }}>
      {!anyData ? (
        <View style={styles.emptyChart}>
          <Text style={styles.emptyText}>Chưa có dữ liệu</Text>
        </View>
      ) : (
        <>
          <View style={{ flexDirection: "row" }}>
            <View style={{ width: LEFT_W, height: CHART_H }}>
              {Array.from({ length: GRID }, (_, i) => {
                const v = (GRID - 1 - i) * step;
                const rawTop = (BAR_AREA_H / (GRID - 1)) * i;
                const top = Math.max(0, rawTop - TICK_SHIFT);

                return (
                  <View
                    key={i}
                    style={{ position: "absolute", top, left: 0, right: 0 }}
                  >
                    <Text style={[styles.yTickText, { color: axisColor }]}>
                      {fmtYAxisCompact(v)}
                    </Text>
                  </View>
                );
              })}
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ height: CHART_H, paddingRight: 12 }}>
                {Array.from({ length: GRID }, (_, i) => (
                  <View
                    key={i}
                    style={{
                      position: "absolute",
                      top: (BAR_AREA_H / (GRID - 1)) * i,
                      left: 0,
                      right: 0,
                      height: 1,
                      backgroundColor: gridColor,
                    }}
                  />
                ))}

                <View
                  style={{
                    position: "absolute",
                    top: BAR_AREA_H,
                    left: 0,
                    right: 0,
                    height: 1,
                    backgroundColor: baseLineColor,
                  }}
                />

                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "flex-end",
                    height: BAR_AREA_H,
                  }}
                >
                  {points.map((p, idx) => {
                    const active = selectedIdx === idx;
                    return (
                      <Pressable
                        key={p.label}
                        onPress={() =>
                          setSelectedIdx((cur) => (cur === idx ? null : idx))
                        }
                        style={{
                          width: 44,
                          marginRight: 10,
                          alignItems: "center",
                          justifyContent: "flex-end",
                        }}
                      >
                        <View
                          style={{
                            width: 44,
                            flexDirection: "row",
                            alignItems: "flex-end",
                            justifyContent: "center",
                          }}
                        >
                          <Animated.View
                            style={{
                              width: 10,
                              height: incAnim[idx],
                              backgroundColor: "#22C55E",
                              opacity: active ? 1 : 0.9,
                              marginRight: 7,
                            }}
                          />
                          <Animated.View
                            style={{
                              width: 10,
                              height: expAnim[idx],
                              backgroundColor: "#EF4444",
                              opacity: active ? 1 : 0.9,
                            }}
                          />
                        </View>
                      </Pressable>
                    );
                  })}
                </View>

                <View
                  style={{ height: 20, marginTop: 8, flexDirection: "row" }}
                >
                  {points.map((p) => (
                    <View
                      key={`xl-${p.label}`}
                      style={{
                        width: 44,
                        marginRight: 10,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text style={[styles.xTickText, { color: axisColor }]}>
                        {p.label}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            </ScrollView>
          </View>

          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View
                style={[styles.legendDot, { backgroundColor: "#22C55E" }]}
              />
              <Text
                style={[
                  styles.legendText,
                  { color: isDark ? "#E5E7EB" : "#334155" },
                ]}
              >
                Thu
              </Text>
            </View>
            <View style={styles.legendItem}>
              <View
                style={[styles.legendDot, { backgroundColor: "#EF4444" }]}
              />
              <Text
                style={[
                  styles.legendText,
                  { color: isDark ? "#E5E7EB" : "#334155" },
                ]}
              >
                Chi
              </Text>
            </View>
          </View>
        </>
      )}
    </View>
  );
}

/** ========= Main ========= */
export default function ReportScreen() {
  const { mode } = useTheme();
  const isDark = mode === "dark";

  const C = useMemo(() => {
    const bg = isDark ? "#020617" : "#F3F6FA";
    const card = isDark ? "rgba(15,23,42,0.98)" : "#FFFFFF";
    const text = isDark ? "rgba(248,250,252,0.96)" : "#0B1220";
    const sub = isDark ? "rgba(148,163,184,0.95)" : "#64748B";
    const stroke = isDark ? "rgba(51,65,85,1)" : "rgba(2,6,23,0.08)";
    const soft = isDark ? "rgba(15,23,42,0.9)" : "#F7FAFC";
    // gradients (chưa xài nhiều nhưng giữ cho future)
    const gIn = ["#34D399", "#22C55E"];
    const gOut = ["#FB7185", "#EF4444"];
    const gNet = ["#60A5FA", "#6366F1"];
    return { bg, card, text, sub, stroke, soft, gIn, gOut, gNet };
  }, [isDark]);

  const shadow = isDark ? {} : styles.shadow;

  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);

  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [selectedMonth, setSelectedMonth] = useState<string>(
    String(new Date().getMonth() + 1),
  );
  const [selectedYear, setSelectedYear] = useState<string>(
    String(new Date().getFullYear()),
  );

  const [sheet, setSheet] = useState<{
    visible: boolean;
    title: string;
    options: SelectOption[];
    current?: string;
    onPick?: (v: string) => void;
  }>({ visible: false, title: "", options: [] });

  /** Animations */
  const aHeader = useRef(new Animated.Value(0)).current;
  const aFilters = useRef(new Animated.Value(0)).current;
  const aCards = useRef(new Animated.Value(0)).current;
  const aMain = useRef(new Animated.Value(0)).current;

  const runAnim = useCallback(() => {
    aHeader.setValue(0);
    aFilters.setValue(0);
    aCards.setValue(0);
    aMain.setValue(0);

    Animated.stagger(90, [
      Animated.timing(aHeader, {
        toValue: 1,
        duration: 420,
        useNativeDriver: true,
      }),
      Animated.timing(aFilters, {
        toValue: 1,
        duration: 420,
        useNativeDriver: true,
      }),
      Animated.timing(aCards, {
        toValue: 1,
        duration: 520,
        useNativeDriver: true,
      }),
      Animated.timing(aMain, {
        toValue: 1,
        duration: 520,
        useNativeDriver: true,
      }),
    ]).start();
  }, [aHeader, aFilters, aCards, aMain]);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [m, cats, txs, ws] = await Promise.all([
        fetchMe(),
        fetchAllCategories(),
        fetchAllTransactions(),
        fetchMyWallets(),
      ]);
      // me không dùng nhưng giữ cho đồng bộ API
      setCategories(cats ?? []);
      setTransactions(txs ?? []);
      setWallets(ws ?? []);
    } finally {
      setLoading(false);
      runAnim();
    }
  }, [runAnim]);

  useEffect(() => {
    load();
  }, [load]);

  const byId = useMemo(
    () => new Map(categories.map((c: any) => [String(c.id), c])),
    [categories],
  );

  const getGroupCategory = useCallback(
    (categoryId: number | string) => {
      const leaf = byId.get(String(categoryId));
      if (!leaf) return undefined;
      if (leaf.parentCategoryId != null)
        return byId.get(String(leaf.parentCategoryId)) ?? leaf;
      return leaf;
    },
    [byId],
  );

  const availableYears: SelectOption[] = useMemo(() => {
    const nowY = new Date().getFullYear();
    const txYears = transactions
      .map((t) => getYear((t as any)?.date))
      .filter((y) => Number.isFinite(y) && y > 1970);

    const fallbackYears = Array.from({ length: 6 }, (_, i) => nowY - i);

    return Array.from(new Set([...fallbackYears, ...txYears]))
      .sort((a, b) => b - a)
      .map((y) => ({ label: `Năm ${y}`, value: String(y) }));
  }, [transactions]);

  const txDerived: DerivedTx[] = useMemo(() => {
    return transactions.map((t) => {
      const leaf = byId.get(String(t.categoryId));
      const group = getGroupCategory(t.categoryId);
      const type =
        normalizeType((t as any)?.type) ??
        normalizeType((leaf as any)?.type) ??
        normalizeType((group as any)?.type);
      return { ...t, type, leafCategory: leaf, groupCategory: group };
    });
  }, [transactions, byId, getGroupCategory]);

  const filteredTransactions: DerivedTx[] = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const y = Number(selectedYear);
    const m = Number(selectedMonth);

    return txDerived.filter((t) => {
      const desc = (t.description ?? "").toLowerCase();
      const leafName = (t.leafCategory?.name ?? "").toLowerCase();
      const groupName = (t.groupCategory?.name ?? "").toLowerCase();

      const matchesSearch =
        !q || desc.includes(q) || leafName.includes(q) || groupName.includes(q);
      const matchesType = typeFilter === "all" || t.type === typeFilter;
      const matchesYear = getYear(t.date) === y;
      const matchesMonth = selectedMonth === "0" || getMonth(t.date) === m;

      return matchesSearch && matchesType && matchesYear && matchesMonth;
    });
  }, [txDerived, searchQuery, typeFilter, selectedYear, selectedMonth]);

  const filteredIncome = useMemo(
    () =>
      filteredTransactions
        .filter((t) => t.type === "income")
        .reduce((s, t) => s + Number(t.amount || 0), 0),
    [filteredTransactions],
  );
  const filteredExpense = useMemo(
    () =>
      filteredTransactions
        .filter((t) => t.type === "expense")
        .reduce((s, t) => s + Number(t.amount || 0), 0),
    [filteredTransactions],
  );
  const net = filteredIncome - filteredExpense;

  const pieModel = useMemo(() => {
    const map = new Map<
      string,
      {
        label: string;
        value: number;
        color: string;
        icon?: string;
        type: TxType;
      }
    >();

    for (const t of filteredTransactions) {
      if (!t.type) continue;

      const group = t.groupCategory ?? getGroupCategory(t.categoryId);
      const label = group?.name ?? `#${t.categoryId}`;
      const key = `${label}|${t.type}`;

      const prev = map.get(key);
      const next = prev
        ? { ...prev, value: prev.value + Number(t.amount || 0) }
        : {
            label,
            value: Number(t.amount || 0),
            color:
              (group as any)?.color ??
              (t.type === "expense" ? "#F87171" : "#34D399"),
            icon: (group as any)?.icon ?? "💰",
            type: t.type,
          };

      map.set(key, next);
    }

    const all = Array.from(map.values()).filter((x) => x.value > 0);
    const expense = all
      .filter((x) => x.type === "expense")
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
    const income = all
      .filter((x) => x.type === "income")
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
    const totalE = expense.reduce((s, x) => s + x.value, 0);
    const totalI = income.reduce((s, x) => s + x.value, 0);

    return { expense, income, totalE, totalI };
  }, [filteredTransactions, getGroupCategory]);

  const leafSummary = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        icon?: string;
        color: string;
        type: TxType;
        total: number;
        count: number;
      }
    >();

    for (const t of filteredTransactions) {
      if (!t.type) continue;
      const leaf = t.leafCategory ?? (byId.get(String(t.categoryId)) as any);
      const name = leaf?.name ?? `#${t.categoryId}`;
      const key = `${name}|${t.type}`;

      const prev = map.get(key);
      const next = prev
        ? {
            ...prev,
            total: prev.total + Number(t.amount || 0),
            count: prev.count + 1,
          }
        : {
            name,
            icon: leaf?.icon ?? (t.type === "expense" ? "📊" : "💰"),
            color:
              leaf?.color ?? (t.type === "expense" ? "#FCA5A5" : "#86EFAC"),
            type: t.type,
            total: Number(t.amount || 0),
            count: 1,
          };

      map.set(key, next);
    }

    const all = Array.from(map.values()).filter((x) => x.total > 0);

    const expense = all
      .filter((x) => x.type === "expense")
      .sort((a, b) => b.total - a.total);
    const income = all
      .filter((x) => x.type === "income")
      .sort((a, b) => b.total - a.total);

    const totalE = expense.reduce((s, r) => s + r.total, 0);
    const totalI = income.reduce((s, r) => s + r.total, 0);

    return { expense, income, totalE, totalI };
  }, [filteredTransactions, byId]);

  const monthlyYear = useMemo(() => {
    const year = Number(selectedYear);
    const income = Array(12).fill(0) as number[];
    const expense = Array(12).fill(0) as number[];

    for (const t of txDerived) {
      if (!t.date) continue;
      if (getYear(t.date) !== year) continue;

      const m = getMonth(t.date);
      if (m < 1 || m > 12) continue;

      const amt = Number(t.amount || 0);
      if (!Number.isFinite(amt) || amt <= 0) continue;

      if (t.type === "income") income[m - 1] += amt;
      else if (t.type === "expense") expense[m - 1] += amt;
    }

    return { income, expense };
  }, [txDerived, selectedYear]);

  const walletRows = useMemo(() => {
    const agg = new Map<
      string,
      {
        id: string;
        name: string;
        icon: string;
        color: string;
        start: number;
        income: number;
        expense: number;
        net: number;
        end: number;
      }
    >();

    wallets.forEach((w) => {
      const start = Number((w as any).balance || 0);
      agg.set(String(w.id), {
        id: String(w.id),
        name: w.name,
        icon: (w as any).icon || "💳",
        color: (w as any).color || "#64748b",
        start,
        income: 0,
        expense: 0,
        net: 0,
        end: start,
      });
    });

    filteredTransactions.forEach((t) => {
      const wid = t.walletId;
      const row = agg.get(String(wid));
      if (!row) return;

      const amount = Number(t.amount || 0);
      if (!Number.isFinite(amount)) return;

      if (t.type === "income") row.income += amount;
      else if (t.type === "expense") row.expense += amount;

      row.net = row.income - row.expense;
      row.end = row.start + row.net;
    });

    return Array.from(agg.values()).sort(
      (a, b) => b.expense - a.expense || b.net - a.net,
    );
  }, [wallets, filteredTransactions]);

  const openSheet = (
    title: string,
    options: SelectOption[],
    current: string,
    onPick: (v: string) => void,
  ) => setSheet({ visible: true, title, options, current, onPick });

  const selectedMonthLabel =
    monthOptions.find((m) => m.value === selectedMonth)?.label ?? "Cả năm";
  const selectedYearLabel =
    availableYears.find((y) => y.value === selectedYear)?.label ??
    `Năm ${selectedYear}`;
  const selectedTypeLabel =
    typeOptions.find((t) => t.value === typeFilter)?.label ?? "Tất cả";

  const exportCSV = useCallback(async () => {
    const periodText =
      selectedMonth === "0"
        ? `Năm ${selectedYear}`
        : `${
            monthOptions.find((m) => m.value === selectedMonth)?.label
          } - ${selectedYear}`;

    let csv = `Báo cáo thu chi - ${periodText}\n\n`;
    csv += "Tổng quan\n";
    csv += `Tổng thu nhập,${filteredIncome}\n`;
    csv += `Tổng chi tiêu,${filteredExpense}\n`;
    csv += `Chênh lệch,${filteredIncome - filteredExpense}\n\n`;

    csv += "Tóm tắt theo danh mục (leaf)\n";
    csv += "Loại,Danh mục,Số giao dịch,Tổng số tiền,%\n";

    leafSummary.expense.forEach((r) => {
      const pct =
        leafSummary.totalE > 0 ? (r.total / leafSummary.totalE) * 100 : 0;
      csv += `Chi tiêu,${r.name},${r.count},${r.total},${pct.toFixed(0)}%\n`;
    });
    csv += `Chi tiêu,Tổng,${leafSummary.expense.reduce(
      (s, r) => s + r.count,
      0,
    )},${leafSummary.totalE},100%\n\n`;

    leafSummary.income.forEach((r) => {
      const pct =
        leafSummary.totalI > 0 ? (r.total / leafSummary.totalI) * 100 : 0;
      csv += `Thu nhập,${r.name},${r.count},${r.total},${pct.toFixed(0)}%\n`;
    });
    csv += `Thu nhập,Tổng,${leafSummary.income.reduce(
      (s, r) => s + r.count,
      0,
    )},${leafSummary.totalI},100%\n\n`;

    csv += `So sánh thu chi theo tháng - Năm ${selectedYear}\n`;
    csv += "Tháng,Thu nhập,Chi tiêu\n";
    for (let i = 0; i < 12; i++) {
      csv += `Tháng ${i + 1},${monthlyYear.income[i]},${
        monthlyYear.expense[i]
      }\n`;
    }

    csv += "\nChi tiết giao dịch\n";
    csv += "Ngày,Loại,Danh mục cha,Danh mục,Số tiền,Mô tả\n";
    filteredTransactions.forEach((t) => {
      const typeText = t.type === "income" ? "Thu nhập" : "Chi tiêu";
      const parentName = t.groupCategory?.name ?? "";
      const leafName = t.leafCategory?.name ?? "";
      csv += `${t.date},${typeText},${parentName},${leafName},${t.amount},"${(
        t.description ?? ""
      ).replace(/"/g, '""')}"\n`;
    });

    const dir =
      (FileSystem as any).documentDirectory ??
      (FileSystem as any).cacheDirectory;
    if (!dir) throw new Error("No writable directory available");

    const fileUri = `${dir}Bao_cao_${selectedYear}_${selectedMonth}.csv`;

    await (FileSystem as any).writeAsStringAsync(fileUri, "\uFEFF" + csv, {
      encoding: "utf8",
    });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, {
        mimeType: "text/csv",
        dialogTitle: "Xuất báo cáo",
      });
    }
  }, [
    selectedMonth,
    selectedYear,
    filteredIncome,
    filteredExpense,
    filteredTransactions,
    monthlyYear,
    leafSummary,
  ]);

  if (loading) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
        <View style={[styles.center, { flex: 1 }]}>
          <ActivityIndicator size="large" />
          <Text style={[styles.loadingText, { color: C.sub }]}>
            Đang tải báo cáo...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 10,
          paddingBottom: 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Animated.View
          style={{
            opacity: aHeader,
            transform: [
              {
                translateY: aHeader.interpolate({
                  inputRange: [0, 1],
                  outputRange: [10, 0],
                }),
              },
            ],
          }}
        >
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.h1, { color: C.text }]}>Báo cáo</Text>
              <Text style={[styles.subTitle, { color: C.sub }]}>
                Tổng quan • Phân tích • Xu hướng
              </Text>
            </View>

            <Pressable
              onPress={exportCSV}
              style={({ pressed }) => [
                styles.exportBtn,
                shadow,
                { opacity: pressed ? 0.88 : 1 },
              ]}
            >
              <Ionicons name="download-outline" size={18} color="#062B20" />
              <Text style={styles.exportBtnText}>Xuất CSV</Text>
            </Pressable>
          </View>
        </Animated.View>

        {/* Filters + Search */}
        <Animated.View
          style={{
            opacity: aFilters,
            transform: [
              {
                translateY: aFilters.interpolate({
                  inputRange: [0, 1],
                  outputRange: [10, 0],
                }),
              },
            ],
          }}
        >
          <View
            style={[
              styles.searchWrap,
              shadow,
              { backgroundColor: C.card, borderColor: C.stroke, marginTop: 12 },
            ]}
          >
            <Ionicons name="search" size={18} color={C.sub} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Tìm kiếm giao dịch, danh mục..."
              placeholderTextColor={C.sub}
              style={[styles.searchInput, { color: C.text }]}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {!!searchQuery && (
              <Pressable onPress={() => setSearchQuery("")} hitSlop={10}>
                <Ionicons name="close-circle" size={18} color={C.sub} />
              </Pressable>
            )}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginTop: 10 }}
          >
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Chip
                label={selectedTypeLabel}
                icon="funnel-outline"
                onPress={() =>
                  openSheet("Chọn loại", typeOptions, typeFilter, setTypeFilter)
                }
                active={typeFilter !== "all"}
              />
              <Chip
                label={selectedMonthLabel}
                icon="calendar-outline"
                onPress={() =>
                  openSheet(
                    "Chọn tháng",
                    monthOptions,
                    selectedMonth,
                    setSelectedMonth,
                  )
                }
                active={selectedMonth !== "0"}
              />
              <Chip
                label={selectedYearLabel}
                icon="time-outline"
                onPress={() =>
                  openSheet(
                    "Chọn năm",
                    availableYears,
                    selectedYear,
                    setSelectedYear,
                  )
                }
                active
              />
            </View>
          </ScrollView>
        </Animated.View>

        {/* KPI Cards */}
        <Animated.View
          style={{
            opacity: aCards,
            transform: [
              {
                translateY: aCards.interpolate({
                  inputRange: [0, 1],
                  outputRange: [12, 0],
                }),
              },
            ],
          }}
        >
          <View style={{ marginTop: 12, gap: 10 }}>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <View
                style={[
                  styles.kpiCard,
                  shadow,
                  {
                    backgroundColor: C.card,
                    borderColor: "rgba(34,197,94,0.25)",
                  },
                ]}
              >
                <View style={styles.kpiTop}>
                  <View
                    style={[
                      styles.kpiIconWrap,
                      { backgroundColor: "rgba(34,197,94,0.14)" },
                    ]}
                  >
                    <Ionicons name="arrow-up" size={16} color="#16A34A" />
                  </View>
                  <Text style={[styles.kpiLabel, { color: C.sub }]}>
                    Thu nhập
                  </Text>
                </View>
                <Text
                  style={[styles.kpiValue, { color: C.text }]}
                  numberOfLines={1}
                >
                  {VND(filteredIncome)}
                </Text>
                <View
                  style={[
                    styles.kpiGlow,
                    { backgroundColor: "rgba(34,197,94,0.10)" },
                  ]}
                />
              </View>

              <View
                style={[
                  styles.kpiCard,
                  shadow,
                  {
                    backgroundColor: C.card,
                    borderColor: "rgba(239,68,68,0.22)",
                  },
                ]}
              >
                <View style={styles.kpiTop}>
                  <View
                    style={[
                      styles.kpiIconWrap,
                      { backgroundColor: "rgba(239,68,68,0.14)" },
                    ]}
                  >
                    <Ionicons name="arrow-down" size={16} color="#EF4444" />
                  </View>
                  <Text style={[styles.kpiLabel, { color: C.sub }]}>
                    Chi tiêu
                  </Text>
                </View>
                <Text
                  style={[styles.kpiValue, { color: C.text }]}
                  numberOfLines={1}
                >
                  {VND(filteredExpense)}
                </Text>
                <View
                  style={[
                    styles.kpiGlow,
                    { backgroundColor: "rgba(239,68,68,0.10)" },
                  ]}
                />
              </View>
            </View>

            <View
              style={[
                styles.kpiCardWide,
                shadow,
                {
                  backgroundColor: C.card,
                  borderColor:
                    net >= 0
                      ? "rgba(99,102,241,0.25)"
                      : "rgba(245,158,11,0.25)",
                },
              ]}
            >
              <View style={styles.kpiWideRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.kpiLabel, { color: C.sub }]}>
                    Chênh lệch
                  </Text>
                  <Text
                    style={[
                      styles.kpiValueBig,
                      { color: net >= 0 ? "#1D4ED8" : "#B45309" },
                    ]}
                    numberOfLines={1}
                  >
                    {VND(Math.abs(net))}
                  </Text>
                </View>

                <View
                  style={[
                    styles.netPill,
                    {
                      backgroundColor:
                        net >= 0
                          ? "rgba(99,102,241,0.14)"
                          : "rgba(245,158,11,0.14)",
                    },
                  ]}
                >
                  <Ionicons
                    name={net >= 0 ? "trending-up" : "trending-down"}
                    size={16}
                    color={net >= 0 ? "#4F46E5" : "#D97706"}
                  />
                  <Text
                    style={[
                      styles.netPillText,
                      { color: net >= 0 ? "#4F46E5" : "#D97706" },
                    ]}
                  >
                    {net >= 0 ? "Dư" : "Thiếu"}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.kpiGlow,
                  {
                    backgroundColor:
                      net >= 0
                        ? "rgba(99,102,241,0.10)"
                        : "rgba(245,158,11,0.10)",
                  },
                ]}
              />
            </View>
          </View>
        </Animated.View>

        {/* Main Sections */}
        <Animated.View
          style={{
            opacity: aMain,
            transform: [
              {
                translateY: aMain.interpolate({
                  inputRange: [0, 1],
                  outputRange: [12, 0],
                }),
              },
            ],
          }}
        >
          {/* Pie */}
          <SectionTitle title="Cơ cấu thu chi" />
          <View style={styles.twoCols}>
            <View
              style={[
                styles.card,
                shadow,
                { backgroundColor: C.card, borderColor: C.stroke },
              ]}
            >
              <View style={styles.cardTop}>
                <Text style={[styles.cardTitle, { color: C.text }]}>
                  Chi tiêu
                </Text>
                <View
                  style={[
                    styles.tag,
                    { backgroundColor: "rgba(239,68,68,0.10)" },
                  ]}
                >
                  <Text style={[styles.tagText, { color: "#EF4444" }]}>
                    Out
                  </Text>
                </View>
              </View>

              {pieModel.expense.length === 0 ? (
                <View style={styles.emptyChart}>
                  <Text style={[styles.emptyText, { color: C.sub }]}>
                    Không có dữ liệu
                  </Text>
                </View>
              ) : (
                <>
                  <View style={{ alignItems: "center", marginTop: 4 }}>
                    <PieChart
                      data={pieModel.expense.map((x) => ({
                        value: x.value,
                        color: x.color,
                        text: `${Math.round(
                          (x.value / Math.max(1, pieModel.totalE)) * 100,
                        )}%`,
                      }))}
                      donut
                      radius={80}
                      innerRadius={46}
                      // ⭐ lấp lỗ trắng theo màu card, khỏi chói
                      innerCircleColor={C.card}
                      isAnimated
                      animationDuration={900}
                      showText
                      textColor={isDark ? "#E2E8F0" : "#0F172A"}
                      textSize={10}
                      focusOnPress
                      centerLabelComponent={() => (
                        <View style={{ alignItems: "center" }}>
                          <Text style={[styles.centerSmall, { color: C.sub }]}>
                            Tổng chi
                          </Text>
                          <Text
                            style={[
                              styles.centerBig,
                              // ⭐ tiền chi màu đỏ cho nổi hẳn
                              { color: "#EF4444" },
                            ]}
                            numberOfLines={1}
                          >
                            {VND(filteredExpense)}
                          </Text>
                        </View>
                      )}
                    />
                  </View>

                  <PieLegendMini
                    items={pieModel.expense.map((x) => ({
                      label: x.label,
                      value: x.value,
                      color: x.color,
                      icon: x.icon,
                    }))}
                    total={pieModel.totalE}
                  />
                </>
              )}
            </View>

            <View
              style={[
                styles.card,
                shadow,
                { backgroundColor: C.card, borderColor: C.stroke },
              ]}
            >
              <View style={styles.cardTop}>
                <Text style={[styles.cardTitle, { color: C.text }]}>
                  Thu nhập
                </Text>
                <View
                  style={[
                    styles.tag,
                    { backgroundColor: "rgba(34,197,94,0.10)" },
                  ]}
                >
                  <Text style={[styles.tagText, { color: "#16A34A" }]}>In</Text>
                </View>
              </View>

              {pieModel.income.length === 0 ? (
                <View style={styles.emptyChart}>
                  <Text style={[styles.emptyText, { color: C.sub }]}>
                    Không có dữ liệu
                  </Text>
                </View>
              ) : (
                <>
                  <View style={{ alignItems: "center", marginTop: 4 }}>
                    <PieChart
                      data={pieModel.income.map((x) => ({
                        value: x.value,
                        color: x.color,
                        text: `${Math.round(
                          (x.value / Math.max(1, pieModel.totalI)) * 100,
                        )}%`,
                      }))}
                      donut
                      radius={80}
                      innerRadius={46}
                      innerCircleColor={C.card}
                      isAnimated
                      animationDuration={900}
                      showText
                      textColor={isDark ? "#E2E8F0" : "#0F172A"}
                      textSize={10}
                      focusOnPress
                      centerLabelComponent={() => (
                        <View style={{ alignItems: "center" }}>
                          <Text style={[styles.centerSmall, { color: C.sub }]}>
                            Tổng thu
                          </Text>
                          <Text
                            style={[
                              styles.centerBig,
                              // ⭐ tiền thu màu xanh
                              { color: "#16A34A" },
                            ]}
                            numberOfLines={1}
                          >
                            {VND(filteredIncome)}
                          </Text>
                        </View>
                      )}
                    />
                  </View>

                  <PieLegendMini
                    items={pieModel.income.map((x) => ({
                      label: x.label,
                      value: x.value,
                      color: x.color,
                      icon: x.icon,
                    }))}
                    total={pieModel.totalI}
                  />
                </>
              )}
            </View>
          </View>

          {/* Monthly chart */}
          <SectionTitle
            title={`Xu hướng thu chi theo tháng - ${selectedYearLabel}`}
          />
          <View
            style={[
              styles.cardWide,
              shadow,
              { backgroundColor: C.card, borderColor: C.stroke },
            ]}
          >
            <MonthlyCompareChartAnimated
              year={Number(selectedYear)}
              income={monthlyYear.income}
              expense={monthlyYear.expense}
            />
          </View>

          {/* Summary by category */}
          <SectionTitle title="Tóm tắt theo danh mục" />
          <View
            style={[
              styles.cardWide,
              shadow,
              { backgroundColor: C.card, borderColor: C.stroke },
            ]}
          >
            {filteredTransactions.length === 0 ? (
              <View style={{ paddingVertical: 16 }}>
                <Text
                  style={[
                    styles.emptyText,
                    { color: C.sub, textAlign: "center" },
                  ]}
                >
                  Không có dữ liệu
                </Text>
              </View>
            ) : (
              <View>
                {leafSummary.expense.length > 0 && (
                  <View style={{ marginBottom: 14 }}>
                    <View style={styles.tableSectionHeader}>
                      <Text
                        style={[styles.tableSectionTitle, { color: C.text }]}
                      >
                        Chi tiêu
                      </Text>
                      <Text
                        style={[styles.tableSectionRight, { color: "#EF4444" }]}
                      >
                        {VND(leafSummary.totalE)}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.tableHeader,
                        { borderBottomColor: C.stroke },
                      ]}
                    >
                      <Text style={[styles.th, { flex: 1.5, color: C.sub }]}>
                        Danh mục
                      </Text>
                      <Text
                        style={[
                          styles.th,
                          { flex: 0.7, textAlign: "right", color: C.sub },
                        ]}
                      >
                        GD
                      </Text>
                      <Text
                        style={[
                          styles.th,
                          { flex: 1.0, textAlign: "right", color: C.sub },
                        ]}
                      >
                        Tổng
                      </Text>
                      <Text
                        style={[
                          styles.th,
                          { flex: 0.6, textAlign: "right", color: C.sub },
                        ]}
                      >
                        %
                      </Text>
                    </View>

                    {leafSummary.expense.map((r) => {
                      const pct =
                        leafSummary.totalE > 0
                          ? (r.total / leafSummary.totalE) * 100
                          : 0;
                      return (
                        <View
                          key={`${r.name}|expense`}
                          style={[
                            styles.tr,
                            { borderBottomColor: "rgba(148,163,184,0.16)" },
                          ]}
                        >
                          <View style={[styles.catCell, { flex: 1.5 }]}>
                            <View
                              style={[
                                styles.avatar,
                                { backgroundColor: r.color },
                              ]}
                            >
                              <Text style={styles.avatarText}>
                                {r.icon ?? "📌"}
                              </Text>
                            </View>
                            <Text
                              style={[styles.tdName, { color: C.text }]}
                              numberOfLines={1}
                            >
                              {r.name}
                            </Text>
                          </View>

                          <Text
                            style={[
                              styles.td,
                              { flex: 0.7, textAlign: "right", color: C.sub },
                            ]}
                          >
                            {r.count}
                          </Text>
                          <Text
                            style={[
                              styles.tdStrong,
                              {
                                flex: 1.0,
                                textAlign: "right",
                                color: "#EF4444",
                              },
                            ]}
                          >
                            {VND(r.total)}
                          </Text>
                          <Text
                            style={[
                              styles.td,
                              { flex: 0.6, textAlign: "right", color: C.sub },
                            ]}
                          >
                            {pct.toFixed(0)}%
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                )}

                {leafSummary.income.length > 0 && (
                  <View>
                    <View style={styles.tableSectionHeader}>
                      <Text
                        style={[styles.tableSectionTitle, { color: C.text }]}
                      >
                        Thu nhập
                      </Text>
                      <Text
                        style={[styles.tableSectionRight, { color: "#16A34A" }]}
                      >
                        {VND(leafSummary.totalI)}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.tableHeader,
                        { borderBottomColor: C.stroke },
                      ]}
                    >
                      <Text style={[styles.th, { flex: 1.5, color: C.sub }]}>
                        Danh mục
                      </Text>
                      <Text
                        style={[
                          styles.th,
                          { flex: 0.7, textAlign: "right", color: C.sub },
                        ]}
                      >
                        GD
                      </Text>
                      <Text
                        style={[
                          styles.th,
                          { flex: 1.0, textAlign: "right", color: C.sub },
                        ]}
                      >
                        Tổng
                      </Text>
                      <Text
                        style={[
                          styles.th,
                          { flex: 0.6, textAlign: "right", color: C.sub },
                        ]}
                      >
                        %
                      </Text>
                    </View>

                    {leafSummary.income.map((r) => {
                      const pct =
                        leafSummary.totalI > 0
                          ? (r.total / leafSummary.totalI) * 100
                          : 0;
                      return (
                        <View
                          key={`${r.name}|income`}
                          style={[
                            styles.tr,
                            { borderBottomColor: "rgba(148,163,184,0.16)" },
                          ]}
                        >
                          <View style={[styles.catCell, { flex: 1.5 }]}>
                            <View
                              style={[
                                styles.avatar,
                                { backgroundColor: r.color },
                              ]}
                            >
                              <Text style={styles.avatarText}>
                                {r.icon ?? "💠"}
                              </Text>
                            </View>
                            <Text
                              style={[styles.tdName, { color: C.text }]}
                              numberOfLines={1}
                            >
                              {r.name}
                            </Text>
                          </View>

                          <Text
                            style={[
                              styles.td,
                              { flex: 0.7, textAlign: "right", color: C.sub },
                            ]}
                          >
                            {r.count}
                          </Text>
                          <Text
                            style={[
                              styles.tdStrong,
                              {
                                flex: 1.0,
                                textAlign: "right",
                                color: "#16A34A",
                              },
                            ]}
                          >
                            {VND(r.total)}
                          </Text>
                          <Text
                            style={[
                              styles.td,
                              { flex: 0.6, textAlign: "right", color: C.sub },
                            ]}
                          >
                            {pct.toFixed(0)}%
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>
            )}
          </View>

          {/* Wallet summary */}
          <SectionTitle title="Tóm tắt theo ví" />
          <View
            style={[
              styles.cardWide,
              shadow,
              { backgroundColor: C.card, borderColor: C.stroke },
            ]}
          >
            {wallets.length === 0 ? (
              <View style={{ paddingVertical: 16 }}>
                <Text
                  style={[
                    styles.emptyText,
                    { color: C.sub, textAlign: "center" },
                  ]}
                >
                  Không có dữ liệu
                </Text>
              </View>
            ) : (
              <View style={{ marginTop: 6 }}>
                <View
                  style={[
                    styles.walletHeaderRow,
                    { borderBottomColor: C.stroke },
                  ]}
                >
                  <Text style={[styles.th, { flex: 1.6, color: C.sub }]}>
                    Ví
                  </Text>
                  <Text
                    style={[
                      styles.th,
                      { flex: 1, textAlign: "right", color: C.sub },
                    ]}
                  >
                    Đầu
                  </Text>
                  <Text
                    style={[
                      styles.th,
                      { flex: 1, textAlign: "right", color: C.sub },
                    ]}
                  >
                    Cuối
                  </Text>
                  <Text
                    style={[
                      styles.th,
                      { flex: 1, textAlign: "right", color: C.sub },
                    ]}
                  >
                    Net
                  </Text>
                </View>

                {walletRows.map((w) => {
                  const isPos = w.net >= 0;
                  return (
                    <View
                      key={w.id}
                      style={[
                        styles.walletRow,
                        { borderBottomColor: "rgba(148,163,184,0.16)" },
                      ]}
                    >
                      <View style={[styles.walletCell, { flex: 1.6 }]}>
                        <View
                          style={[
                            styles.walletAvatar,
                            { backgroundColor: w.color },
                          ]}
                        >
                          <Text style={styles.avatarText}>{w.icon}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[styles.walletName, { color: C.text }]}
                            numberOfLines={1}
                          >
                            {w.name}
                          </Text>
                          <Text
                            style={[styles.walletSub, { color: C.sub }]}
                            numberOfLines={1}
                          >
                            Thu {VND(w.income)} • Chi {VND(w.expense)}
                          </Text>
                        </View>
                      </View>

                      <Text
                        style={[
                          styles.td,
                          { flex: 1, textAlign: "right", color: C.sub },
                        ]}
                      >
                        {VND(w.start)}
                      </Text>
                      <Text
                        style={[
                          styles.td,
                          { flex: 1, textAlign: "right", color: C.sub },
                        ]}
                      >
                        {VND(w.end)}
                      </Text>
                      <Text
                        style={[
                          styles.tdStrong,
                          {
                            flex: 1,
                            textAlign: "right",
                            color: isPos ? "#16A34A" : "#EF4444",
                          },
                        ]}
                      >
                        {isPos ? "▲ " : "▼ "}
                        {VND(Math.abs(w.net))}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          <View style={{ height: 24 }} />
        </Animated.View>
      </ScrollView>

      {/* Bottom Sheet */}
      {sheet.visible && (
        <View style={styles.sheetOverlay}>
          <Pressable
            style={styles.sheetBackdrop}
            onPress={() => setSheet((s) => ({ ...s, visible: false }))}
          />
          <View
            style={[
              styles.sheet,
              shadow,
              { backgroundColor: isDark ? "#0B1220" : "#FFFFFF" },
            ]}
          >
            <View style={styles.sheetHead}>
              <Text
                style={[
                  styles.sheetTitle,
                  { color: isDark ? "#E2E8F0" : "#0B1220" },
                ]}
              >
                {sheet.title}
              </Text>
              <Pressable
                onPress={() => setSheet((s) => ({ ...s, visible: false }))}
                hitSlop={10}
              >
                <Ionicons
                  name="close"
                  size={20}
                  color={isDark ? "#E2E8F0" : "#0B1220"}
                />
              </Pressable>
            </View>

            <FlatList
              data={sheet.options}
              keyExtractor={(it) => it.value}
              renderItem={({ item }) => {
                const active = item.value === sheet.current;
                return (
                  <Pressable
                    onPress={() => {
                      sheet.onPick?.(item.value);
                      setSheet((s) => ({ ...s, visible: false }));
                      runAnim();
                    }}
                    style={({ pressed }) => [
                      styles.sheetItem,
                      {
                        backgroundColor: active
                          ? isDark
                            ? "rgba(255,255,255,0.08)"
                            : "#F1F5F9"
                          : "transparent",
                        opacity: pressed ? 0.9 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.sheetItemText,
                        {
                          fontFamily: active ? FONT_SEMI : FONT_REG,
                          color: isDark ? "#E2E8F0" : "#0B1220",
                        },
                      ]}
                    >
                      {item.label}
                    </Text>
                    {active ? (
                      <Ionicons
                        name="checkmark"
                        size={18}
                        color={isDark ? "#34D399" : "#16A34A"}
                      />
                    ) : null}
                  </Pressable>
                );
              }}
              style={{ maxHeight: 360 }}
              showsVerticalScrollIndicator={false}
            />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

/** ========= Styles ========= */
const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: { alignItems: "center", justifyContent: "center" },
  loadingText: { marginTop: 10, fontFamily: FONT_REG },

  shadow: {
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  h1: { fontFamily: FONT_BOLD, fontSize: 22 },

  exportBtn: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#34D399",
  },
  exportBtnText: { fontFamily: FONT_SEMI, color: "#062B20", fontSize: 13.5 },

  searchWrap: {
    height: 46,
    borderRadius: 18,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontFamily: FONT_REG,
    fontSize: 13.5,
    paddingVertical: Platform.OS === "android" ? 0 : 8,
  },

  chip: {
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 19,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
  },
  chipActive: {},
  chipText: { fontFamily: FONT_REG, fontSize: 12.5 },
  chipTextActive: { fontFamily: FONT_SEMI },
  chipChev: { fontSize: 14, marginTop: -2 },

  // KPI cards
  kpiCard: {
    flex: 1,
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    overflow: "hidden",
    minHeight: 92,
  },
  kpiCardWide: {
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    overflow: "hidden",
    minHeight: 84,
  },
  kpiTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  kpiIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  kpiLabel: { fontFamily: FONT_REG, fontSize: 12.5 },
  kpiValue: { marginTop: 8, fontFamily: FONT_BOLD, fontSize: 14.5 },
  kpiValueBig: { marginTop: 6, fontFamily: FONT_BOLD, fontSize: 18 },
  kpiGlow: {
    position: "absolute",
    right: -20,
    bottom: -20,
    width: 120,
    height: 120,
    borderRadius: 999,
  },

  kpiWideRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  netPill: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  netPillText: { fontFamily: FONT_SEMI, fontSize: 12.5 },

  sectionTitle: { fontFamily: FONT_BOLD, fontSize: 16 },

  twoCols: { flexDirection: "row", gap: 12, marginTop: 6 },

  card: { flex: 1, borderRadius: 18, padding: 14, borderWidth: 1 },
  cardWide: { borderRadius: 18, padding: 14, borderWidth: 1 },

  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardTitle: { fontFamily: FONT_SEMI, fontSize: 13 },

  tag: {
    height: 26,
    paddingHorizontal: 10,
    borderRadius: 13,
    justifyContent: "center",
  },
  tagText: { fontFamily: FONT_SEMI, fontSize: 12 },

  emptyChart: { height: 170, alignItems: "center", justifyContent: "center" },
  emptyText: { fontFamily: FONT_REG },

  centerSmall: { fontFamily: FONT_REG, fontSize: 11 },
  centerBig: { marginTop: 2, fontFamily: FONT_BOLD, fontSize: 12.5 },

  legendRow: {
    flexDirection: "row",
    gap: 16,
    justifyContent: "center",
    marginTop: 10,
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 8 },
  legendDot: { width: 10, height: 10, borderRadius: 999 },
  legendText: { fontFamily: FONT_REG, fontSize: 12 },

  legendRowMini: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
  },
  legendMiniText: {
    flex: 1,
    fontFamily: FONT_REG,
    fontSize: 12,
  },
  legendMiniRight: { fontFamily: FONT_REG, fontSize: 12 },

  yTickText: { fontFamily: FONT_REG, fontSize: 11 },
  xTickText: {
    marginTop: 6,
    fontFamily: FONT_REG,
    fontSize: 11,
  },

  tableSectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
    marginTop: 6,
  },
  tableSectionTitle: { fontFamily: FONT_BOLD, fontSize: 13.5 },
  tableSectionRight: { fontFamily: FONT_BOLD, fontSize: 13.5 },

  tableHeader: {
    flexDirection: "row",
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  th: { fontFamily: FONT_REG, fontSize: 12 },

  tr: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  td: { fontFamily: FONT_REG, fontSize: 12 },
  tdName: { flex: 1, fontFamily: FONT_REG, fontSize: 12 },
  tdStrong: { fontFamily: FONT_SEMI, fontSize: 12 },

  catCell: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 14 },

  walletHeaderRow: {
    flexDirection: "row",
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  walletRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  walletCell: { flexDirection: "row", alignItems: "center", gap: 10 },
  walletAvatar: {
    width: 34,
    height: 34,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  walletName: { fontFamily: FONT_SEMI, fontSize: 12 },
  walletSub: { marginTop: 2, fontFamily: FONT_REG, fontSize: 11 },

  sheetOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    justifyContent: "flex-end",
  },
  sheetBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(2,6,23,0.45)",
  },
  sheet: { padding: 14, borderTopLeftRadius: 18, borderTopRightRadius: 18 },
  sheetHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  sheetTitle: { fontFamily: FONT_BOLD, fontSize: 14 },
  sheetItem: {
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sheetItemText: { fontSize: 13.5 },
  subTitle: {
    marginTop: 4,
    fontFamily: FONT_REG,
    fontSize: 12.5,
    lineHeight: 17,
  },
});
