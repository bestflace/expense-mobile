import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useRef,
} from "react";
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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute } from "@react-navigation/native";
import Toast from "react-native-toast-message";

import { checkBudgetAndNotifyInApp } from "../../services/budgets";
import SelectModal from "../../components/SelectModal";
import {
  updateTransaction,
  softDeleteTransaction,
  TxType,
} from "../../services/transactions";
import { fetchCategories, Category } from "../../services/dashboard";
import { api } from "../../services/api";
import { useTheme } from "../../theme/ThemeContext";

type Wallet = { id: string | number; name?: string; title?: string };

const GREEN = "#4EECA5";
const RED = "#EF4444";
const ORANGE = "#F97316";

function onlyDigits(s: string) {
  return s.replace(/[^\d]/g, "");
}

function parentKey(c: any) {
  return (
    c?.parentCategoryId ??
    c?.parent_id ??
    c?.parentId ??
    c?.parent_category_id ??
    null
  );
}

function safeText(x: any) {
  return String(x ?? "");
}

function inferIsoDate(tx: any) {
  const v =
    tx?.date ??
    tx?.transactionDate ??
    tx?.transaction_date ??
    tx?.createdAt ??
    tx?.created_at ??
    null;

  if (!v) return "";

  const s = String(v);
  if (s.includes("T")) return s.slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;

  try {
    return new Date(s).toISOString().slice(0, 10);
  } catch {
    return "";
  }
}

function formatMoney(value: string) {
  const n = Number(value || 0);
  if (!n) return "0 đ";
  return n.toLocaleString("vi-VN") + " đ";
}

export default function EditTransactionScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();

  const { mode } = useTheme();
  const isDark = mode === "dark";

  const ui = useMemo(() => {
    if (!isDark) {
      return {
        bg: "#F3F6F5",
        card: "#FFFFFF",
        card2: "#F8FAFC",
        input: "#EEF3F1",
        text: "#0F172A",
        muted: "rgba(15,23,42,0.58)",
        subtle: "rgba(15,23,42,0.35)",
        border: "rgba(15,23,42,0.08)",
        danger: RED,
      };
    }

    return {
      bg: "#020617",
      card: "rgba(15,23,42,0.96)",
      card2: "rgba(30,41,59,0.82)",
      input: "rgba(30,41,59,0.92)",
      text: "rgba(248,250,252,0.98)",
      muted: "rgba(148,163,184,0.86)",
      subtle: "rgba(148,163,184,0.58)",
      border: "rgba(148,163,184,0.25)",
      danger: "#F97373",
    };
  }, [isDark]);

  const shadow = isDark ? styles.darkShadow : styles.shadow;

  const tx = route.params?.tx;
  const txId = tx?.id ?? tx?.transactionId ?? tx?.transaction_id;

  const initType: TxType = (tx?.category_type ??
    tx?.type ??
    (Number(tx?.amount ?? 0) >= 0 ? "income" : "expense")) as TxType;

  const initAmount = Math.abs(Number(tx?.amount ?? 0)) || 0;

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [type, setType] = useState<TxType>(initType);
  const lastTypeRef = useRef(type);

  const [categories, setCategories] = useState<Category[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const didMount = useRef(false);

  const [categoryId, setCategoryId] = useState<any>(
    tx?.categoryId ?? tx?.category_id ?? null,
  );
  const [subCategoryId, setSubCategoryId] = useState<any>(
    tx?.subCategoryId ?? tx?.sub_category_id ?? null,
  );
  const [walletId, setWalletId] = useState<any>(
    tx?.walletId ?? tx?.wallet_id ?? null,
  );

  const [amountText, setAmountText] = useState(
    initAmount ? String(initAmount) : "",
  );
  const [date, setDate] = useState(inferIsoDate(tx));
  const [description, setDescription] = useState(
    tx?.description ?? tx?.note ?? "",
  );

  const [picker, setPicker] = useState<
    null | "category" | "subCategory" | "wallet"
  >(null);

  const isIncome = type === "income";
  const mainColor = isIncome ? GREEN : ORANGE;

  const showToast = (msg: string) => {
    Toast.hide();
    Toast.show({
      type: "info",
      text1: msg,
      position: "top",
      visibilityTime: 1800,
      topOffset: 60,
    });
  };

  const load = useCallback(async () => {
    try {
      setLoading(true);

      const [cats, ws] = await Promise.all([
        fetchCategories().catch(() => []),
        api
          .get("/api/wallets")
          .then((r) => r.data?.data ?? r.data ?? [])
          .catch(() => []),
      ]);

      const catsArr = Array.isArray(cats) ? cats : [];
      const wsArr = Array.isArray(ws) ? ws : [];

      setCategories(catsArr);
      setWallets(wsArr);

      if (!walletId && wsArr.length) setWalletId(wsArr[0]?.id);

      if (categoryId) return;

      const roots = catsArr.filter(
        (c: any) => !parentKey(c) && c?.type === type,
      );

      if (roots.length) setCategoryId(roots[0].id);
    } finally {
      setLoading(false);
    }
  }, [type]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!categories.length) return;

    const rawLeafId =
      tx?.subCategoryId ??
      tx?.sub_category_id ??
      tx?.categoryId ??
      tx?.category_id ??
      null;

    if (!rawLeafId) return;

    const leafId = String(rawLeafId);
    const leaf = categories.find((c: any) => String(c.id) === leafId);
    if (!leaf) return;

    const parentId = parentKey(leaf);

    if (parentId) {
      setCategoryId(String(parentId));
      setSubCategoryId(String(leaf.id));
    } else {
      setCategoryId(String(leaf.id));
      setSubCategoryId(null);
    }
  }, [
    categories,
    tx?.categoryId,
    tx?.category_id,
    tx?.subCategoryId,
    tx?.sub_category_id,
  ]);

  useEffect(() => {
    if (!subCategoryId) return;

    const sub = categories.find((c) => String(c.id) === String(subCategoryId));
    if (sub && String(parentKey(sub)) === String(categoryId)) return;

    setSubCategoryId(null);
  }, [categoryId, categories, subCategoryId]);

  useEffect(() => {
    if (!categories.length) return;

    if (!didMount.current) {
      didMount.current = true;
      return;
    }

    if (lastTypeRef.current === type) return;
    lastTypeRef.current = type;

    const roots = categories.filter(
      (c: any) => !parentKey(c) && c?.type === type,
    );

    setCategoryId(roots[0]?.id ?? null);
    setSubCategoryId(null);
  }, [type, categories]);

  const rootCategories = useMemo(() => {
    return categories
      .filter((c: any) => !parentKey(c) && c?.type === type)
      .sort((a: any, b: any) =>
        safeText(a.name).localeCompare(safeText(b.name), "vi"),
      );
  }, [categories, type]);

  const subCategories = useMemo(() => {
    if (!categoryId) return [];
    return categories
      .filter((c: any) => String(parentKey(c)) === String(categoryId))
      .sort((a: any, b: any) =>
        safeText(a.name).localeCompare(safeText(b.name), "vi"),
      );
  }, [categories, categoryId]);

  const categoryLabel = useMemo(() => {
    const c = categories.find((x: any) => String(x.id) === String(categoryId));
    return c?.name ?? "";
  }, [categories, categoryId]);

  const subCategoryLabel = useMemo(() => {
    const c = categories.find(
      (x: any) => String(x.id) === String(subCategoryId),
    );
    return c?.name ?? "";
  }, [categories, subCategoryId]);

  const walletLabel = useMemo(() => {
    const w = wallets.find((x: any) => String(x.id) === String(walletId));
    return w?.name ?? w?.title ?? "";
  }, [wallets, walletId]);

  const validate = () => {
    if (!txId) return "Không tìm thấy id giao dịch";

    const amt = Number(amountText || "0");
    if (!Number.isFinite(amt) || amt <= 0) return "Số tiền phải lớn hơn 0";
    if (!categoryId) return "Vui lòng chọn danh mục";
    if (!walletId) return "Vui lòng chọn ví";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date))
      return "Ngày phải theo dạng YYYY-MM-DD";

    return null;
  };

  const leafCategoryId = subCategoryId ?? categoryId;

  const onSave = async () => {
    const msg = validate();
    if (msg) return showToast(msg);

    try {
      setSubmitting(true);

      await updateTransaction(txId, {
        type,
        amount: Number(amountText),
        categoryId: leafCategoryId,
        walletId,
        date,
        description: description?.trim() ?? "",
      });

      await checkBudgetAndNotifyInApp();

      showToast("Lưu thay đổi thành công");
      setTimeout(() => nav.goBack(), 450);
    } catch (e: any) {
      showToast(
        e?.response?.data?.message ?? "Cập nhật thất bại. Vui lòng thử lại.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const onDelete = () => {
    if (!txId) return;

    Alert.alert("Xóa giao dịch", "Bạn chắc chắn muốn xóa giao dịch này?", [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: async () => {
          try {
            setSubmitting(true);

            await softDeleteTransaction(txId);

            showToast("Xóa giao dịch thành công");
            setTimeout(() => nav.goBack(), 450);
          } catch (e: any) {
            showToast(e?.response?.data?.message ?? "Xóa thất bại.");
          } finally {
            setSubmitting(false);
          }
        },
      },
    ]);
  };

  return (
    <View style={[styles.screen, { backgroundColor: ui.bg }]}>
      <View style={{ height: insets.top, backgroundColor: ui.bg }} />

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 10,
          paddingBottom: insets.bottom + 28,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => nav.goBack()}
            hitSlop={10}
            style={styles.backBtn}
          >
            <Ionicons name="chevron-back" size={24} color={ui.text} />
          </Pressable>

          <View style={{ flex: 1 }}>
            <Text style={[styles.h1, { color: ui.text }]}>
              Chỉnh sửa giao dịch
            </Text>
            <Text style={[styles.h2, { color: ui.muted }]}>
              Cập nhật thông tin giao dịch đã ghi nhận.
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
          <View
            style={[
              styles.previewIcon,
              {
                backgroundColor: `${mainColor}22`,
                borderColor: `${mainColor}44`,
              },
            ]}
          >
            <Ionicons
              name={
                isIncome
                  ? "arrow-down-circle-outline"
                  : "arrow-up-circle-outline"
              }
              size={28}
              color={mainColor}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={[styles.previewLabel, { color: ui.muted }]}>
              {isIncome ? "Khoản thu" : "Khoản chi"}
            </Text>

            <Text
              style={[
                styles.previewAmount,
                { color: isIncome ? GREEN : ui.danger },
              ]}
              numberOfLines={1}
            >
              {isIncome ? "+" : "-"}
              {formatMoney(amountText)}
            </Text>

            <Text
              style={[styles.previewDesc, { color: ui.muted }]}
              numberOfLines={1}
            >
              {categoryLabel || "Chưa chọn danh mục"} •{" "}
              {walletLabel || "Chưa chọn ví"}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: ui.card, borderColor: ui.border },
            shadow,
          ]}
        >
          {loading ? (
            <View style={styles.centerLoading}>
              <ActivityIndicator color={GREEN} />
              <Text style={[styles.loadingText, { color: ui.muted }]}>
                Đang tải giao dịch...
              </Text>
            </View>
          ) : (
            <>
              <Text style={[styles.label, { color: ui.text }]}>
                Loại giao dịch
              </Text>

              <View style={styles.typeRow}>
                <TypeButton
                  label="Chi tiêu"
                  icon="arrow-up-circle-outline"
                  active={type === "expense"}
                  color={ORANGE}
                  ui={ui}
                  onPress={() => setType("expense")}
                />
                <TypeButton
                  label="Thu nhập"
                  icon="arrow-down-circle-outline"
                  active={type === "income"}
                  color={GREEN}
                  ui={ui}
                  onPress={() => setType("income")}
                />
              </View>

              <Text style={[styles.label, { color: ui.text, marginTop: 14 }]}>
                Số tiền
              </Text>

              <View
                style={[
                  styles.amountInput,
                  { backgroundColor: ui.input, borderColor: ui.border },
                ]}
              >
                <Text style={[styles.currency, { color: mainColor }]}>₫</Text>
                <TextInput
                  value={amountText}
                  onChangeText={(t) => setAmountText(onlyDigits(t))}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={ui.muted}
                  style={[styles.amountText, { color: ui.text }]}
                />
              </View>

              <View style={styles.twoCols}>
                <FieldBox
                  label="Danh mục"
                  value={categoryLabel}
                  placeholder="Chọn danh mục"
                  icon="folder-outline"
                  onPress={() => setPicker("category")}
                  disabled={rootCategories.length === 0}
                  ui={ui}
                />

                <FieldBox
                  label="Danh mục con"
                  value={subCategoryLabel}
                  placeholder={
                    subCategories.length ? "Chọn danh mục con" : "Không có"
                  }
                  icon="folder-open-outline"
                  onPress={() => setPicker("subCategory")}
                  disabled={subCategories.length === 0}
                  ui={ui}
                />
              </View>

              <View style={styles.twoCols}>
                <FieldBox
                  label="Ví"
                  value={walletLabel}
                  placeholder="Chọn ví"
                  icon="wallet-outline"
                  onPress={() => setPicker("wallet")}
                  disabled={wallets.length === 0}
                  ui={ui}
                />

                <View style={{ flex: 1 }}>
                  <Text style={[styles.label, { color: ui.text }]}>Ngày</Text>
                  <View
                    style={[
                      styles.inputBox,
                      { backgroundColor: ui.input, borderColor: ui.border },
                    ]}
                  >
                    <Ionicons name="calendar-outline" size={17} color={GREEN} />
                    <TextInput
                      value={date}
                      onChangeText={setDate}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor={ui.muted}
                      style={[styles.inputText, { color: ui.text }]}
                    />
                  </View>
                </View>
              </View>

              <Text style={[styles.label, { color: ui.text, marginTop: 14 }]}>
                Mô tả
              </Text>

              <View
                style={[
                  styles.textArea,
                  { backgroundColor: ui.input, borderColor: ui.border },
                ]}
              >
                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Nhập mô tả..."
                  placeholderTextColor={ui.muted}
                  multiline
                  textAlignVertical="top"
                  style={[styles.textAreaInput, { color: ui.text }]}
                />
              </View>
            </>
          )}
        </View>

        <View style={styles.bottomRow}>
          <Pressable
            onPress={onDelete}
            disabled={submitting || loading}
            style={({ pressed }) => [
              styles.deleteBtn,
              {
                backgroundColor: "rgba(239,68,68,0.12)",
                opacity: submitting || loading ? 0.6 : pressed ? 0.9 : 1,
              },
            ]}
          >
            <Ionicons name="trash-outline" size={18} color={ui.danger} />
            <Text style={[styles.deleteBtnText, { color: ui.danger }]}>
              Xóa
            </Text>
          </Pressable>

          <Pressable
            onPress={onSave}
            disabled={submitting || loading}
            style={({ pressed }) => [
              styles.primaryBtn,
              {
                backgroundColor: GREEN,
                opacity: submitting || loading ? 0.65 : pressed ? 0.9 : 1,
              },
              shadow,
            ]}
          >
            {submitting ? (
              <ActivityIndicator color="#063B2B" />
            ) : (
              <>
                <Ionicons name="save-outline" size={18} color="#063B2B" />
                <Text style={styles.primaryBtnText}>Lưu thay đổi</Text>
              </>
            )}
          </Pressable>
        </View>
      </ScrollView>

      <SelectModal
        visible={picker === "category"}
        title="Chọn danh mục"
        selectedValue={categoryId}
        items={rootCategories.map((c: any) => ({ label: c.name, value: c.id }))}
        onClose={() => setPicker(null)}
        onPick={(v) => {
          setCategoryId(v);
          setPicker(null);
        }}
      />

      <SelectModal
        visible={picker === "subCategory"}
        title="Chọn danh mục con"
        selectedValue={subCategoryId}
        items={subCategories.map((c: any) => ({ label: c.name, value: c.id }))}
        onClose={() => setPicker(null)}
        onPick={(v) => {
          setSubCategoryId(v);
          setPicker(null);
        }}
      />

      <SelectModal
        visible={picker === "wallet"}
        title="Chọn ví"
        selectedValue={walletId}
        items={wallets.map((w: any) => ({
          label: w.name ?? w.title ?? "Ví",
          value: w.id,
        }))}
        onClose={() => setPicker(null)}
        onPick={(v) => {
          setWalletId(v);
          setPicker(null);
        }}
      />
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
      <Ionicons name={icon} size={18} color={active ? color : ui.muted} />
      <Text style={[styles.typeText, { color: active ? color : ui.text }]}>
        {label}
      </Text>
    </Pressable>
  );
}

function FieldBox({
  label,
  value,
  placeholder,
  icon,
  onPress,
  disabled,
  ui,
}: {
  label: string;
  value: string;
  placeholder: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  onPress: () => void;
  disabled?: boolean;
  ui: any;
}) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={[styles.label, { color: ui.text }]}>{label}</Text>

      <Pressable
        onPress={onPress}
        disabled={disabled}
        style={({ pressed }) => [
          styles.selectBox,
          {
            backgroundColor: ui.input,
            borderColor: ui.border,
            opacity: disabled ? 0.55 : pressed ? 0.9 : 1,
          },
        ]}
      >
        <Ionicons name={icon} size={16} color={GREEN} />

        <Text
          numberOfLines={1}
          style={[styles.selectText, { color: value ? ui.text : ui.muted }]}
        >
          {value || placeholder}
        </Text>

        <Ionicons name="chevron-down" size={15} color={ui.muted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  backBtn: {
    width: 34,
    height: 34,
    justifyContent: "center",
    alignItems: "center",
  },
  h1: {
    fontFamily: "Faustina_700Bold",
    fontSize: 24,
    letterSpacing: -0.4,
  },
  h2: {
    marginTop: 3,
    fontFamily: "Faustina_400Regular",
    fontSize: 13,
    lineHeight: 18,
  },
  previewCard: {
    marginTop: 16,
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
    borderWidth: 1,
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
    fontSize: 28,
    letterSpacing: -0.5,
  },
  previewDesc: {
    marginTop: 4,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
  },
  card: {
    marginTop: 14,
    borderRadius: 24,
    borderWidth: 1,
    padding: 15,
  },
  centerLoading: {
    minHeight: 260,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    marginTop: 10,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
  },
  label: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13,
    marginBottom: 8,
  },
  typeRow: {
    flexDirection: "row",
    gap: 12,
  },
  typeBtn: {
    flex: 1,
    height: 44,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  typeText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13,
  },
  amountInput: {
    height: 54,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  currency: {
    fontFamily: "Faustina_700Bold",
    fontSize: 20,
  },
  amountText: {
    flex: 1,
    fontFamily: "Faustina_700Bold",
    fontSize: 22,
  },
  twoCols: {
    marginTop: 14,
    flexDirection: "row",
    gap: 12,
  },
  selectBox: {
    height: 44,
    borderRadius: 17,
    borderWidth: 1,
    paddingHorizontal: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  selectText: {
    flex: 1,
    fontFamily: "Faustina_700Bold",
    fontSize: 12.5,
  },
  inputBox: {
    height: 44,
    borderRadius: 17,
    borderWidth: 1,
    paddingHorizontal: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  inputText: {
    flex: 1,
    fontFamily: "Faustina_700Bold",
    fontSize: 12.5,
  },
  textArea: {
    minHeight: 110,
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
  },
  textAreaInput: {
    minHeight: 82,
    fontFamily: "Faustina_500Medium",
    fontSize: 13,
    lineHeight: 18,
  },
  bottomRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 16,
  },
  deleteBtn: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 7,
  },
  deleteBtnText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13.5,
  },
  primaryBtn: {
    flex: 1.45,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 7,
  },
  primaryBtnText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13.5,
    color: "#063B2B",
  },
  shadow: {
    shadowColor: "#0F172A",
    shadowOpacity: 0.09,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  darkShadow: {
    shadowColor: "#000",
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
});
