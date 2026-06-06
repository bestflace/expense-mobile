import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

import { useTheme } from "../theme/ThemeContext";
import {
  fetchTrash,
  forceDeleteTransaction,
  restoreTransaction,
} from "../services/dashboard";
import { checkBudgetAndNotifyInApp } from "../services/budgets";

const GREEN = "#4EECA5";
const ORANGE = "#F97316";
const RED = "#EF4444";

type TxType = "income" | "expense";

type UI = {
  bg: string;
  card: string;
  card2: string;
  input: string;
  text: string;
  muted: string;
  subtle: string;
  border: string;
  danger: string;
  warning: string;
};

function getPalette(isDark: boolean): UI {
  if (isDark) {
    return {
      bg: "#020617",
      card: "rgba(15,23,42,0.96)",
      card2: "rgba(30,41,59,0.82)",
      input: "rgba(30,41,59,0.92)",
      text: "rgba(248,250,252,0.98)",
      muted: "rgba(148,163,184,0.86)",
      subtle: "rgba(148,163,184,0.56)",
      border: "rgba(148,163,184,0.25)",
      danger: "#F97373",
      warning: "#F59E0B",
    };
  }

  return {
    bg: "#F3F6F5",
    card: "#FFFFFF",
    card2: "#F8FAFC",
    input: "#EEF3F1",
    text: "#0F172A",
    muted: "rgba(15,23,42,0.58)",
    subtle: "rgba(15,23,42,0.36)",
    border: "rgba(15,23,42,0.08)",
    danger: RED,
    warning: "#F59E0B",
  };
}

function fmtVnd(n: number) {
  const abs = Math.abs(Number(n || 0));
  try {
    return new Intl.NumberFormat("vi-VN").format(abs) + " đ";
  } catch {
    return `${abs} đ`;
  }
}

function pickTxId(t: any) {
  return t?.id ?? t?.transactionId ?? t?.transaction_id;
}

function pickType(t: any): TxType {
  const amount = Number(t?.amount ?? 0);

  return (t?.type ??
    t?.category_type ??
    (amount >= 0 ? "income" : "expense")) as TxType;
}

function pickDescription(t: any) {
  return (
    t?.description ||
    t?.note ||
    t?.categoryName ||
    t?.category_name ||
    "Giao dịch đã xóa"
  );
}

function pickCategoryName(t: any) {
  return t?.categoryName ?? t?.category_name ?? t?.category ?? "";
}

function pickWalletName(t: any) {
  return t?.walletName ?? t?.wallet_name ?? t?.wallet ?? "";
}

function pickDateText(t: any) {
  const raw =
    t?.date ??
    t?.tx_date ??
    t?.transactionDate ??
    t?.transaction_date ??
    t?.created_at ??
    t?.createdAt;

  if (!raw) return "";

  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw).slice(0, 10);

  return d.toLocaleDateString("vi-VN");
}

function pickDeletedText(t: any) {
  const raw = t?.deletedAt ?? t?.deleted_at;
  if (!raw) return "";

  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "";

  return d.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function getTrashSummary(rows: any[]) {
  return rows.reduce(
    (acc, item) => {
      const amount = Math.abs(Number(item?.amount || 0));
      const type = pickType(item);

      acc.totalAmount += amount;

      if (type === "income") {
        acc.incomeCount += 1;
        acc.incomeAmount += amount;
      } else {
        acc.expenseCount += 1;
        acc.expenseAmount += amount;
      }

      return acc;
    },
    {
      totalAmount: 0,
      incomeCount: 0,
      expenseCount: 0,
      incomeAmount: 0,
      expenseAmount: 0,
    },
  );
}

function TrashTxItem({
  item,
  index,
  ui,
  shadow,
  selectMode,
  checked,
  onToggle,
  onEnterSelectMode,
  onRestoreSingle,
  onForceDeleteSingle,
}: {
  item: any;
  index: number;
  ui: UI;
  shadow: any;
  selectMode: boolean;
  checked: boolean;
  onToggle: (id: string) => void;
  onEnterSelectMode: (id: string) => void;
  onRestoreSingle: (id: string) => void;
  onForceDeleteSingle: (id: string) => void;
}) {
  const txId = pickTxId(item);
  if (!txId) return null;

  const idStr = String(txId);
  const type = pickType(item);
  const amount = Math.abs(Number(item.amount ?? 0));

  const isIncome = type === "income";
  const accent = isIncome ? GREEN : ORANGE;
  const amountColor = isIncome ? GREEN : ui.danger;

  const desc = pickDescription(item);
  const categoryName = pickCategoryName(item);
  const walletName = pickWalletName(item);
  const dateTxt = pickDateText(item);
  const deletedAt = pickDeletedText(item);

  const a = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    a.setValue(0);

    Animated.timing(a, {
      toValue: 1,
      duration: 260,
      delay: Math.min(index * 24, 180),
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [a, index]);

  const translateY = a.interpolate({
    inputRange: [0, 1],
    outputRange: [8, 0],
  });

  return (
    <Animated.View style={{ opacity: a, transform: [{ translateY }] }}>
      <Pressable
        onLongPress={() => onEnterSelectMode(idStr)}
        delayLongPress={220}
        onPress={() => {
          if (selectMode) onToggle(idStr);
        }}
        style={({ pressed }) => [
          styles.txCard,
          {
            backgroundColor: ui.card,
            borderColor: checked ? GREEN : ui.border,
            opacity: pressed ? 0.92 : 1,
          },
          shadow,
        ]}
      >
        <View style={styles.txTop}>
          {selectMode ? (
            <Pressable
              onPress={() => onToggle(idStr)}
              hitSlop={8}
              style={[
                styles.checkbox,
                {
                  borderColor: checked ? GREEN : ui.border,
                  backgroundColor: checked ? GREEN : "transparent",
                },
              ]}
            >
              {checked ? (
                <Ionicons name="checkmark" size={15} color="#063B2B" />
              ) : null}
            </Pressable>
          ) : (
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor: `${accent}18`,
                  borderColor: `${accent}38`,
                },
              ]}
            >
              <Ionicons
                name={
                  isIncome
                    ? "arrow-down-circle-outline"
                    : "arrow-up-circle-outline"
                }
                size={23}
                color={accent}
              />
            </View>
          )}

          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              style={[styles.txTitle, { color: ui.text }]}
              numberOfLines={1}
            >
              {desc}
            </Text>

            <Text style={[styles.txSub, { color: ui.muted }]} numberOfLines={1}>
              {categoryName || "Không rõ danh mục"}
              {walletName ? ` • ${walletName}` : ""}
            </Text>

            <View style={styles.metaLine}>
              <View style={[styles.miniChip, { backgroundColor: ui.input }]}>
                <Ionicons name="calendar-outline" size={11} color={ui.subtle} />
                <Text style={[styles.miniChipText, { color: ui.muted }]}>
                  {dateTxt || "--"}
                </Text>
              </View>

              {deletedAt ? (
                <View
                  style={[
                    styles.miniChip,
                    { backgroundColor: "rgba(239,68,68,0.10)" },
                  ]}
                >
                  <Ionicons name="trash-outline" size={11} color={ui.danger} />
                  <Text style={[styles.miniChipText, { color: ui.danger }]}>
                    {deletedAt}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>

          <View style={styles.amountBlock}>
            <Text style={[styles.txAmount, { color: amountColor }]}>
              {isIncome ? "+" : "-"}
              {fmtVnd(amount)}
            </Text>
            <Text style={[styles.typeText, { color: ui.muted }]}>
              {isIncome ? "Thu nhập" : "Chi tiêu"}
            </Text>
          </View>
        </View>

        {!selectMode ? (
          <View style={styles.actionsRow}>
            <Pressable
              onPress={() => onRestoreSingle(idStr)}
              android_ripple={{ color: "rgba(6,95,70,0.12)" }}
              style={({ pressed }) => [
                styles.actionBtn,
                {
                  backgroundColor: "rgba(78,236,165,0.16)",
                  borderColor: "rgba(78,236,165,0.32)",
                  opacity: pressed && Platform.OS !== "android" ? 0.9 : 1,
                },
              ]}
            >
              <Ionicons name="refresh-outline" size={16} color={GREEN} />
              <Text style={[styles.actionText, { color: GREEN }]}>
                Khôi phục
              </Text>
            </Pressable>

            <Pressable
              onPress={() => onForceDeleteSingle(idStr)}
              android_ripple={{ color: "rgba(239,68,68,0.14)" }}
              style={({ pressed }) => [
                styles.actionBtn,
                {
                  backgroundColor: "rgba(239,68,68,0.12)",
                  borderColor: "rgba(239,68,68,0.26)",
                  opacity: pressed && Platform.OS !== "android" ? 0.9 : 1,
                },
              ]}
            >
              <Ionicons name="trash-outline" size={16} color={ui.danger} />
              <Text style={[styles.actionText, { color: ui.danger }]}>
                Xóa hẳn
              </Text>
            </Pressable>
          </View>
        ) : (
          <View style={[styles.selectHint, { backgroundColor: ui.input }]}>
            <Ionicons name="finger-print-outline" size={15} color={GREEN} />
            <Text style={[styles.selectHintText, { color: ui.muted }]}>
              Chạm để chọn hoặc bỏ chọn giao dịch này
            </Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

export default function TransactionTrashScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();

  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getPalette(isDark), [isDark]);
  const shadow = isDark ? styles.darkShadow : styles.shadow;

  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Record<string, boolean>>({});

  const selectedIds = useMemo(
    () => Object.keys(selected).filter((k) => selected[k]),
    [selected],
  );

  const allIds = useMemo(() => {
    return rows
      .map((r) => String(pickTxId(r)))
      .filter((x) => x && x !== "undefined");
  }, [rows]);

  const selectedCount = selectedIds.length;
  const count = rows.length;

  const summary = useMemo(() => getTrashSummary(rows), [rows]);

  const fade = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(10)).current;

  const animateIn = useCallback(() => {
    fade.setValue(0);
    rise.setValue(10);

    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(rise, {
        toValue: 0,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [fade, rise]);

  const clearSelection = useCallback(() => {
    setSelected({});
    setSelectMode(false);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const r = await fetchTrash();
      const list = Array.isArray(r) ? r : [];

      setRows(list);

      setSelected((prev) => {
        if (!prev || !Object.keys(prev).length) return prev;

        const keep = new Set(list.map((x) => String(pickTxId(x))));
        const next: Record<string, boolean> = {};

        Object.keys(prev).forEach((k) => {
          if (keep.has(k) && prev[k]) next[k] = true;
        });

        return next;
      });
    } finally {
      setLoading(false);
      animateIn();
    }
  }, [animateIn]);

  useEffect(() => {
    load();
  }, [load]);

  const onRestoreSingle = useCallback(
    async (id: string) => {
      try {
        await restoreTransaction(id);
        await checkBudgetAndNotifyInApp();

        Toast.show({
          type: "success",
          text1: "Đã khôi phục giao dịch",
        });

        await load();
      } catch (e: any) {
        Alert.alert(
          "Không khôi phục được",
          e?.response?.data?.message ?? e?.message ?? "Lỗi khôi phục giao dịch",
        );
      }
    },
    [load],
  );

  const onForceDeleteSingle = useCallback(
    async (id: string) => {
      Alert.alert(
        "Xóa vĩnh viễn?",
        "Giao dịch sẽ bị xóa khỏi hệ thống và không thể khôi phục.",
        [
          { text: "Hủy", style: "cancel" },
          {
            text: "Xóa",
            style: "destructive",
            onPress: async () => {
              try {
                await forceDeleteTransaction(id);

                Toast.show({
                  type: "success",
                  text1: "Đã xóa vĩnh viễn",
                });

                await load();
              } catch (e: any) {
                Alert.alert(
                  "Không xóa được",
                  e?.response?.data?.message ??
                    e?.message ??
                    "Lỗi xóa vĩnh viễn",
                );
              }
            },
          },
        ],
      );
    },
    [load],
  );

  const toggleSelect = useCallback((id: string) => {
    setSelected((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const enterSelectMode = useCallback((id: string) => {
    setSelectMode(true);
    setSelected((prev) => ({ ...prev, [id]: true }));
  }, []);

  const selectAll = useCallback(() => {
    const next: Record<string, boolean> = {};
    allIds.forEach((id) => {
      next[id] = true;
    });

    setSelected(next);
    setSelectMode(true);
  }, [allIds]);

  const unselectAll = useCallback(() => {
    setSelected({});
  }, []);

  const bulkRestore = useCallback(
    async (ids: string[]) => {
      if (!ids.length) return;

      Alert.alert(
        "Khôi phục giao dịch",
        `Bạn muốn khôi phục ${ids.length} giao dịch đã chọn?`,
        [
          { text: "Hủy", style: "cancel" },
          {
            text: "Khôi phục",
            onPress: async () => {
              try {
                await Promise.all(ids.map((id) => restoreTransaction(id)));
                await checkBudgetAndNotifyInApp();

                Toast.show({
                  type: "success",
                  text1: `Đã khôi phục ${ids.length} giao dịch`,
                });

                clearSelection();
                await load();
              } catch (e: any) {
                Alert.alert(
                  "Không khôi phục được",
                  e?.response?.data?.message ??
                    e?.message ??
                    "Lỗi khôi phục giao dịch",
                );
              }
            },
          },
        ],
      );
    },
    [clearSelection, load],
  );

  const bulkDelete = useCallback(
    async (ids: string[]) => {
      if (!ids.length) return;

      Alert.alert(
        "Xóa vĩnh viễn",
        `Bạn muốn xóa vĩnh viễn ${ids.length} giao dịch đã chọn?\nHành động này không thể hoàn tác.`,
        [
          { text: "Hủy", style: "cancel" },
          {
            text: "Xóa",
            style: "destructive",
            onPress: async () => {
              try {
                await Promise.all(ids.map((id) => forceDeleteTransaction(id)));

                Toast.show({
                  type: "success",
                  text1: `Đã xóa vĩnh viễn ${ids.length} giao dịch`,
                });

                clearSelection();
                await load();
              } catch (e: any) {
                Alert.alert(
                  "Không xóa được",
                  e?.response?.data?.message ??
                    e?.message ??
                    "Lỗi xóa vĩnh viễn",
                );
              }
            },
          },
        ],
      );
    },
    [clearSelection, load],
  );

  const renderItem = useCallback(
    ({ item, index }: { item: any; index: number }) => {
      const id = pickTxId(item);
      if (!id) return null;

      const idStr = String(id);

      return (
        <TrashTxItem
          item={item}
          index={index}
          ui={ui}
          shadow={shadow}
          selectMode={selectMode}
          checked={!!selected[idStr]}
          onToggle={toggleSelect}
          onEnterSelectMode={enterSelectMode}
          onRestoreSingle={onRestoreSingle}
          onForceDeleteSingle={onForceDeleteSingle}
        />
      );
    },
    [
      ui,
      shadow,
      selectMode,
      selected,
      toggleSelect,
      enterSelectMode,
      onRestoreSingle,
      onForceDeleteSingle,
    ],
  );

  return (
    <View style={[styles.root, { backgroundColor: ui.bg }]}>
      <View style={{ height: insets.top, backgroundColor: ui.bg }} />

      <View style={styles.page}>
        <Animated.View
          style={{ opacity: fade, transform: [{ translateY: rise }] }}
        >
          <View style={styles.headerRow}>
            <Pressable
              onPress={() =>
                selectMode ? clearSelection() : navigation.goBack()
              }
              style={({ pressed }) => [
                styles.backBtn,
                {
                  backgroundColor: ui.card,
                  borderColor: ui.border,
                  opacity: pressed ? 0.85 : 1,
                },
                shadow,
              ]}
              hitSlop={10}
            >
              <Ionicons
                name={selectMode ? "close" : "chevron-back"}
                size={23}
                color={ui.text}
              />
            </Pressable>

            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.h1, { color: ui.text }]} numberOfLines={1}>
                {selectMode ? "Chọn giao dịch" : "Giỏ rác giao dịch"}
              </Text>

              <Text style={[styles.sub, { color: ui.muted }]} numberOfLines={2}>
                {selectMode
                  ? `Đã chọn ${selectedCount}/${count} giao dịch`
                  : "Khôi phục hoặc xóa vĩnh viễn các giao dịch đã xóa mềm."}
              </Text>
            </View>

            <Pressable
              disabled={!count}
              onPress={() => {
                if (selectMode) clearSelection();
                else setSelectMode(true);
              }}
              style={[
                styles.selectModeBtn,
                {
                  backgroundColor: selectMode
                    ? "rgba(239,68,68,0.12)"
                    : ui.card,
                  borderColor: selectMode ? "rgba(239,68,68,0.25)" : ui.border,
                  opacity: count ? 1 : 0.5,
                },
                shadow,
              ]}
            >
              <Ionicons
                name={selectMode ? "close-outline" : "checkbox-outline"}
                size={18}
                color={selectMode ? ui.danger : GREEN}
              />
            </Pressable>
          </View>

          <LinearGradient
            colors={
              isDark
                ? ["rgba(78,236,165,0.24)", "rgba(15,23,42,0.98)"]
                : ["rgba(78,236,165,0.38)", "#FFFFFF"]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.heroCard,
              { borderColor: isDark ? ui.border : "rgba(78,236,165,0.30)" },
              shadow,
            ]}
          >
            <View style={styles.heroTop}>
              <View style={styles.heroIcon}>
                <Ionicons name="trash-outline" size={28} color="#063B2B" />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={[styles.heroLabel, { color: ui.muted }]}>
                  Tổng giá trị trong giỏ rác
                </Text>

                <Text
                  style={[styles.heroAmount, { color: ui.text }]}
                  numberOfLines={1}
                >
                  {fmtVnd(summary.totalAmount)}
                </Text>

                <Text style={[styles.heroDesc, { color: ui.muted }]}>
                  {count} giao dịch đang chờ xử lý
                </Text>
              </View>
            </View>

            <View style={styles.statRow}>
              <StatBox
                label="Thu nhập"
                value={`${summary.incomeCount}`}
                amount={fmtVnd(summary.incomeAmount)}
                icon="arrow-down-circle-outline"
                color={GREEN}
                ui={ui}
              />

              <StatBox
                label="Chi tiêu"
                value={`${summary.expenseCount}`}
                amount={fmtVnd(summary.expenseAmount)}
                icon="arrow-up-circle-outline"
                color={ui.danger}
                ui={ui}
              />
            </View>
          </LinearGradient>

          {selectMode ? (
            <View
              style={[
                styles.bulkBar,
                { backgroundColor: ui.card, borderColor: ui.border },
                shadow,
              ]}
            >
              <Pressable
                onPress={() => {
                  if (selectedCount === allIds.length && allIds.length > 0) {
                    unselectAll();
                  } else {
                    selectAll();
                  }
                }}
                style={({ pressed }) => [
                  styles.bulkBtn,
                  {
                    backgroundColor: ui.input,
                    borderColor: ui.border,
                    opacity: pressed ? 0.9 : 1,
                  },
                ]}
              >
                <Ionicons name="checkbox-outline" size={16} color={ui.text} />
                <Text style={[styles.bulkBtnText, { color: ui.text }]}>
                  {selectedCount === allIds.length && allIds.length > 0
                    ? "Bỏ chọn"
                    : "Chọn tất cả"}
                </Text>
              </Pressable>

              <Pressable
                disabled={!selectedCount}
                onPress={() => bulkRestore(selectedIds)}
                style={({ pressed }) => [
                  styles.bulkBtnStrong,
                  {
                    opacity: !selectedCount ? 0.45 : pressed ? 0.92 : 1,
                    backgroundColor: "rgba(78,236,165,0.18)",
                    borderColor: "rgba(78,236,165,0.34)",
                  },
                ]}
              >
                <Ionicons name="refresh-outline" size={16} color={GREEN} />
                <Text style={[styles.bulkStrongText, { color: GREEN }]}>
                  Khôi phục
                </Text>
              </Pressable>

              <Pressable
                disabled={!selectedCount}
                onPress={() => bulkDelete(selectedIds)}
                style={({ pressed }) => [
                  styles.bulkIconBtn,
                  {
                    opacity: !selectedCount ? 0.45 : pressed ? 0.92 : 1,
                    backgroundColor: "rgba(239,68,68,0.12)",
                    borderColor: "rgba(239,68,68,0.26)",
                  },
                ]}
              >
                <Ionicons name="trash-outline" size={17} color={ui.danger} />
              </Pressable>
            </View>
          ) : (
            <View style={[styles.guideBox, { backgroundColor: `${GREEN}12` }]}>
              <Ionicons
                name="information-circle-outline"
                size={16}
                color={GREEN}
              />
              <Text style={[styles.guideText, { color: ui.muted }]}>
                Nhấn giữ một giao dịch để bật chế độ chọn nhiều.
              </Text>
            </View>
          )}
        </Animated.View>

        <View style={{ flex: 1, marginTop: 12 }}>
          {loading ? (
            <View
              style={[
                styles.loadingBox,
                { backgroundColor: ui.card, borderColor: ui.border },
                shadow,
              ]}
            >
              <ActivityIndicator color={GREEN} />
              <Text style={[styles.loadingText, { color: ui.muted }]}>
                Đang tải giỏ rác...
              </Text>
            </View>
          ) : (
            <FlatList
              data={rows}
              keyExtractor={(it, idx) => String(pickTxId(it) ?? `trash-${idx}`)}
              renderItem={renderItem}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingBottom: insets.bottom + 24,
                flexGrow: rows.length === 0 ? 1 : undefined,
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
                    <Ionicons
                      name="trash-bin-outline"
                      size={58}
                      color={GREEN}
                    />
                  </View>

                  <Text style={[styles.emptyTitle, { color: ui.text }]}>
                    Giỏ rác trống
                  </Text>

                  <Text style={[styles.emptySub, { color: ui.muted }]}>
                    Những giao dịch bị xóa mềm sẽ xuất hiện tại đây để bạn khôi
                    phục hoặc xóa vĩnh viễn.
                  </Text>

                  <Pressable
                    onPress={() => navigation.goBack()}
                    style={[styles.emptyBtn, { backgroundColor: GREEN }]}
                  >
                    <Ionicons
                      name="arrow-back-outline"
                      size={17}
                      color="#063B2B"
                    />
                    <Text style={styles.emptyBtnText}>Quay lại</Text>
                  </Pressable>
                </View>
              }
            />
          )}
        </View>
      </View>
    </View>
  );
}

function StatBox({
  label,
  value,
  amount,
  icon,
  color,
  ui,
}: {
  label: string;
  value: string;
  amount: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  color: string;
  ui: UI;
}) {
  return (
    <View
      style={[
        styles.statBox,
        {
          backgroundColor: ui.input,
          borderColor: ui.border,
        },
      ]}
    >
      <View style={[styles.statIcon, { backgroundColor: `${color}18` }]}>
        <Ionicons name={icon} size={17} color={color} />
      </View>

      <View style={{ flex: 1 }}>
        <Text style={[styles.statLabel, { color: ui.muted }]}>{label}</Text>
        <Text style={[styles.statValue, { color: ui.text }]}>{value}</Text>
        <Text
          style={[styles.statAmount, { color: ui.muted }]}
          numberOfLines={1}
        >
          {amount}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },

  page: {
    flex: 1,
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingTop: 10,
  },

  shadow: {
    shadowColor: "#0F172A",
    shadowOpacity: 0.09,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },

  darkShadow: {
    shadowColor: "#000",
    shadowOpacity: 0.24,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },

  headerRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
  },

  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },

  h1: {
    fontFamily: "Faustina_700Bold",
    fontSize: 23,
    letterSpacing: -0.4,
  },

  sub: {
    marginTop: 2,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
    lineHeight: 18,
  },

  selectModeBtn: {
    width: 40,
    height: 40,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  heroCard: {
    marginTop: 16,
    borderRadius: 28,
    borderWidth: 1,
    padding: 16,
    overflow: "hidden",
  },

  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },

  heroIcon: {
    width: 60,
    height: 60,
    borderRadius: 23,
    backgroundColor: GREEN,
    alignItems: "center",
    justifyContent: "center",
  },

  heroLabel: {
    fontFamily: "Faustina_500Medium",
    fontSize: 12.5,
  },

  heroAmount: {
    marginTop: 3,
    fontFamily: "Faustina_700Bold",
    fontSize: 26,
    letterSpacing: -0.5,
  },

  heroDesc: {
    marginTop: 4,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
  },

  statRow: {
    marginTop: 14,
    flexDirection: "row",
    gap: 10,
  },

  statBox: {
    flex: 1,
    minHeight: 76,
    borderRadius: 20,
    borderWidth: 1,
    padding: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },

  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },

  statLabel: {
    fontFamily: "Faustina_500Medium",
    fontSize: 11.5,
  },

  statValue: {
    marginTop: 1,
    fontFamily: "Faustina_700Bold",
    fontSize: 16,
  },

  statAmount: {
    marginTop: 1,
    fontFamily: "Faustina_400Regular",
    fontSize: 11.2,
  },

  bulkBar: {
    marginTop: 12,
    borderRadius: 22,
    borderWidth: 1,
    padding: 10,
    flexDirection: "row",
    gap: 9,
    alignItems: "center",
  },

  bulkBtn: {
    flex: 1.2,
    height: 40,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 7,
  },

  bulkBtnText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 12.3,
  },

  bulkBtnStrong: {
    flex: 1,
    height: 40,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 7,
  },

  bulkIconBtn: {
    width: 42,
    height: 40,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  bulkStrongText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 12.3,
  },

  guideBox: {
    marginTop: 12,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  guideText: {
    flex: 1,
    fontFamily: "Faustina_400Regular",
    fontSize: 12,
    lineHeight: 17,
  },

  loadingBox: {
    borderRadius: 24,
    borderWidth: 1,
    paddingVertical: 24,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },

  loadingText: {
    fontFamily: "Faustina_500Medium",
    fontSize: 12.5,
  },

  txCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
  },

  txTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },

  txTitle: {
    fontFamily: "Faustina_700Bold",
    fontSize: 15,
  },

  txSub: {
    marginTop: 3,
    fontFamily: "Faustina_400Regular",
    fontSize: 12,
  },

  metaLine: {
    marginTop: 8,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },

  miniChip: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },

  miniChipText: {
    fontFamily: "Faustina_500Medium",
    fontSize: 10.5,
  },

  amountBlock: {
    alignItems: "flex-end",
    maxWidth: 112,
  },

  txAmount: {
    fontFamily: "Faustina_700Bold",
    fontSize: 14.5,
  },

  typeText: {
    marginTop: 3,
    fontFamily: "Faustina_400Regular",
    fontSize: 11,
  },

  actionsRow: {
    marginTop: 14,
    flexDirection: "row",
    gap: 10,
  },

  actionBtn: {
    flex: 1,
    height: 42,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 7,
  },

  actionText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 12.5,
  },

  selectHint: {
    marginTop: 14,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  selectHintText: {
    flex: 1,
    fontFamily: "Faustina_400Regular",
    fontSize: 12,
  },

  emptyWrap: {
    flex: 1,
    minHeight: 420,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 26,
  },

  emptyIcon: {
    width: 96,
    height: 96,
    borderRadius: 34,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  emptyTitle: {
    marginTop: 18,
    fontFamily: "Faustina_700Bold",
    fontSize: 22,
    letterSpacing: -0.4,
  },

  emptySub: {
    marginTop: 8,
    textAlign: "center",
    fontFamily: "Faustina_400Regular",
    fontSize: 13,
    lineHeight: 19,
  },

  emptyBtn: {
    marginTop: 18,
    height: 44,
    borderRadius: 22,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 7,
  },

  emptyBtnText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13.5,
    color: "#063B2B",
  },
});
