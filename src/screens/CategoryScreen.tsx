// src/screens/CategoryScreen.tsx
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
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import Toast from "react-native-toast-message";

import ConfirmDeleteModal from "../components/ConfirmDeleteModal";
import { ICON_BY_KEY } from "../constants/categoryPicker";
import {
  Category,
  deleteCategory,
  fetchAllCategories,
} from "../services/categories";
import { useTheme } from "../theme/ThemeContext";

const GREEN = "#4EECA5";
const RED = "#EF4444";
const ORANGE = "#F97316";

type Ui = ReturnType<typeof getPalette>;

function getPalette(isDark: boolean) {
  return isDark
    ? {
        bg: "#020617",
        card: "rgba(15,23,42,0.96)",
        input: "rgba(30,41,59,0.92)",
        text: "rgba(248,250,252,0.98)",
        muted: "rgba(148,163,184,0.86)",
        border: "rgba(148,163,184,0.25)",
        subtle: "rgba(148,163,184,0.55)",
      }
    : {
        bg: "#F3F6F5",
        card: "#FFFFFF",
        input: "#EEF3F1",
        text: "#0F172A",
        muted: "rgba(15,23,42,0.58)",
        border: "rgba(15,23,42,0.08)",
        subtle: "rgba(15,23,42,0.36)",
      };
}

const parentIdOf = (c: any) =>
  c?.parentCategoryId ??
  c?.parent_category_id ??
  c?.parentId ??
  c?.parent_id ??
  null;
const colorOf = (c: any) => {
  const raw = String(c?.color ?? c?.colorHex ?? c?.color_hex ?? "").trim();
  if (!raw) return c?.type === "income" ? GREEN : ORANGE;
  return raw.startsWith("#") ? raw : `#${raw}`;
};
const iconText = (raw?: string | null) => {
  if (!raw) return "💸";
  if ((ICON_BY_KEY as any)[raw])
    return String((ICON_BY_KEY as any)[raw]).replace(/\uFE0F/g, "");
  return /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(String(raw))
    ? String(raw).replace(/\uFE0F/g, "")
    : "💸";
};
const errMsg = (e: any) =>
  e?.response?.data?.message || e?.message || "Có lỗi xảy ra";

export default function CategoryScreen() {
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getPalette(isDark), [isDark]);
  const shadow = isDark ? styles.darkShadow : styles.shadow;

  const [loading, setLoading] = useState(true);
  const [all, setAll] = useState<Category[]>([]);
  const [tab, setTab] = useState<"income" | "expense">("expense");
  const [q, setQ] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const rows = await fetchAllCategories();
      setAll(Array.isArray(rows) ? rows : []);
    } catch (e) {
      Toast.show({ type: "error", text1: errMsg(e) });
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const data = useMemo(() => {
    const keyword = q.trim().toLowerCase();
    const filtered = all.filter((c: any) => {
      const sameType = c.type === tab;
      const match =
        !keyword ||
        String(c.name || "")
          .toLowerCase()
          .includes(keyword);
      return sameType && match;
    });

    const parents = filtered.filter((c: any) => parentIdOf(c) == null);
    const childrenByParent = new Map<string, Category[]>();

    all
      .filter((c: any) => c.type === tab && parentIdOf(c) != null)
      .forEach((child: any) => {
        const k = String(parentIdOf(child));
        const arr = childrenByParent.get(k) || [];
        arr.push(child);
        childrenByParent.set(k, arr);
      });

    const incomeCount = all.filter((x: any) => x.type === "income").length;
    const expenseCount = all.filter((x: any) => x.type === "expense").length;

    return { parents, childrenByParent, incomeCount, expenseCount };
  }, [all, tab, q]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await deleteCategory((deleteTarget as any).id);
      Toast.show({ type: "success", text1: "Đã xóa danh mục" });
      setDeleteTarget(null);
      load();
    } catch (e) {
      Toast.show({ type: "error", text1: errMsg(e) });
    } finally {
      setDeleting(false);
    }
  };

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
            <Text style={[styles.title, { color: ui.text }]}>Danh mục</Text>
            <Text style={[styles.subtitle, { color: ui.muted }]}>
              Tổ chức thu chi theo nhóm rõ ràng hơn.
            </Text>
          </View>

          <Pressable
            onPress={() =>
              nav.navigate("AddCategory", { mode: "parent", type: tab })
            }
            style={[styles.addBtn, { backgroundColor: GREEN }]}
          >
            <Ionicons name="add" size={22} color="#063B2B" />
          </Pressable>
        </View>

        <LinearGradient
          colors={
            tab === "income" ? ["#4EECA5", "#22C55E"] : ["#FDBA74", "#F97316"]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.hero, shadow]}
        >
          <View>
            <Text style={styles.heroLabel}>Tổng danh mục</Text>
            <Text style={styles.heroValue}>
              {tab === "income" ? data.incomeCount : data.expenseCount}
            </Text>
            <Text style={styles.heroDesc}>
              {tab === "income" ? "Danh mục thu nhập" : "Danh mục chi tiêu"}
            </Text>
          </View>
          <Ionicons
            name={tab === "income" ? "trending-up-outline" : "cart-outline"}
            size={46}
            color="rgba(6,59,43,0.72)"
          />
        </LinearGradient>

        <View
          style={[
            styles.tabBox,
            { backgroundColor: ui.card, borderColor: ui.border },
            shadow,
          ]}
        >
          <TabButton
            label="Chi tiêu"
            count={data.expenseCount}
            active={tab === "expense"}
            color={ORANGE}
            onPress={() => setTab("expense")}
            ui={ui}
          />
          <TabButton
            label="Thu nhập"
            count={data.incomeCount}
            active={tab === "income"}
            color={GREEN}
            onPress={() => setTab("income")}
            ui={ui}
          />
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
            placeholder="Tìm danh mục..."
            placeholderTextColor={ui.muted}
            style={[styles.searchInput, { color: ui.text }]}
          />
        </View>

        <View style={styles.sectionRow}>
          <Text style={[styles.sectionTitle, { color: ui.text }]}>
            Danh sách
          </Text>
          <Pressable
            onPress={() =>
              nav.navigate("AddCategory", { mode: "parent", type: tab })
            }
          >
            <Text style={[styles.link, { color: GREEN }]}>Thêm mới</Text>
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={GREEN} />
            <Text style={[styles.emptyText, { color: ui.muted }]}>
              Đang tải danh mục...
            </Text>
          </View>
        ) : data.parents.length === 0 ? (
          <View
            style={[
              styles.empty,
              { backgroundColor: ui.card, borderColor: ui.border },
              shadow,
            ]}
          >
            <Ionicons name="folder-open-outline" size={46} color={GREEN} />
            <Text style={[styles.emptyTitle, { color: ui.text }]}>
              Chưa có danh mục
            </Text>
            <Text style={[styles.emptyText, { color: ui.muted }]}>
              Tạo danh mục để phân loại giao dịch tốt hơn.
            </Text>
          </View>
        ) : (
          <View style={{ gap: 11 }}>
            {data.parents.map((cat: any) => {
              const id = String(cat.id);
              const children = data.childrenByParent.get(id) || [];
              const open = expanded[id] ?? true;
              const color = colorOf(cat);

              return (
                <View
                  key={id}
                  style={[
                    styles.catCard,
                    { backgroundColor: ui.card, borderColor: ui.border },
                    shadow,
                  ]}
                >
                  <Pressable
                    onPress={() => setExpanded((p) => ({ ...p, [id]: !open }))}
                    style={styles.catTop}
                  >
                    <View
                      style={[
                        styles.catIcon,
                        { backgroundColor: `${color}18` },
                      ]}
                    >
                      <Text style={styles.emoji}>{iconText(cat.icon)}</Text>
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text
                        style={[styles.catName, { color: ui.text }]}
                        numberOfLines={1}
                      >
                        {cat.name}
                      </Text>
                      <Text style={[styles.catSub, { color: ui.muted }]}>
                        {children.length} danh mục con
                      </Text>
                    </View>

                    <Pressable
                      onPress={() =>
                        nav.navigate("AddSubCategory", {
                          parentId: cat.id,
                          parentName: cat.name,
                          type: cat.type,
                        })
                      }
                      style={[
                        styles.iconBtn,
                        { backgroundColor: `${GREEN}18` },
                      ]}
                    >
                      <Ionicons name="add" size={17} color={GREEN} />
                    </Pressable>

                    <Pressable
                      onPress={() => nav.navigate("EditCategory", { cat })}
                      style={[styles.iconBtn, { backgroundColor: ui.input }]}
                    >
                      <Ionicons
                        name="create-outline"
                        size={17}
                        color={ui.muted}
                      />
                    </Pressable>

                    <Pressable
                      onPress={() => setDeleteTarget(cat)}
                      style={[
                        styles.iconBtn,
                        { backgroundColor: "rgba(239,68,68,0.12)" },
                      ]}
                    >
                      <Ionicons name="trash-outline" size={17} color={RED} />
                    </Pressable>

                    <Ionicons
                      name={open ? "chevron-up" : "chevron-down"}
                      size={17}
                      color={ui.muted}
                    />
                  </Pressable>

                  {open && children.length > 0 && (
                    <View
                      style={[styles.childBox, { backgroundColor: ui.input }]}
                    >
                      {children.map((child: any) => {
                        const cColor = colorOf(child);
                        return (
                          <Pressable
                            key={String(child.id)}
                            onPress={() =>
                              nav.navigate("EditCategory", { cat: child })
                            }
                            style={styles.childRow}
                          >
                            <View
                              style={[
                                styles.childIcon,
                                { backgroundColor: `${cColor}18` },
                              ]}
                            >
                              <Text style={styles.childEmoji}>
                                {iconText(child.icon)}
                              </Text>
                            </View>
                            <Text
                              style={[styles.childName, { color: ui.text }]}
                              numberOfLines={1}
                            >
                              {child.name}
                            </Text>
                            <Pressable
                              onPress={() => setDeleteTarget(child)}
                              style={styles.childDelete}
                            >
                              <Ionicons
                                name="trash-outline"
                                size={15}
                                color={RED}
                              />
                            </Pressable>
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      <ConfirmDeleteModal
        visible={!!deleteTarget}
        title="Xóa danh mục?"
        message={`Bạn có chắc muốn xóa "${(deleteTarget as any)?.name ?? ""}"?`}
        deleting={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </View>
  );
}

function TabButton({
  label,
  count,
  active,
  color,
  onPress,
  ui,
}: {
  label: string;
  count: number;
  active: boolean;
  color: string;
  onPress: () => void;
  ui: Ui;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.tab,
        {
          backgroundColor: active ? `${color}20` : "transparent",
          borderColor: active ? `${color}55` : "transparent",
        },
      ]}
    >
      <Text style={[styles.tabText, { color: active ? color : ui.muted }]}>
        {label}
      </Text>
      <View
        style={[
          styles.countPill,
          { backgroundColor: active ? color : ui.input },
        ]}
      >
        <Text
          style={[styles.countText, { color: active ? "#063B2B" : ui.muted }]}
        >
          {count}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  title: { fontFamily: "Faustina_700Bold", fontSize: 29, letterSpacing: -0.7 },
  subtitle: {
    marginTop: 3,
    fontFamily: "Faustina_400Regular",
    fontSize: 13,
    lineHeight: 18,
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  hero: {
    marginTop: 18,
    borderRadius: 30,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heroLabel: {
    fontFamily: "Faustina_600SemiBold",
    color: "rgba(6,59,43,0.72)",
    fontSize: 13,
  },
  heroValue: {
    marginTop: 4,
    fontFamily: "Faustina_700Bold",
    color: "#063B2B",
    fontSize: 38,
  },
  heroDesc: {
    fontFamily: "Faustina_500Medium",
    color: "rgba(6,59,43,0.74)",
    fontSize: 12.5,
  },
  tabBox: {
    marginTop: 14,
    borderWidth: 1,
    borderRadius: 24,
    padding: 6,
    flexDirection: "row",
    gap: 6,
  },
  tab: {
    flex: 1,
    height: 42,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  tabText: { fontFamily: "Faustina_700Bold", fontSize: 13 },
  countPill: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 7,
  },
  countText: { fontFamily: "Faustina_700Bold", fontSize: 11 },
  search: {
    marginTop: 14,
    height: 46,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  searchInput: { flex: 1, fontFamily: "Faustina_600SemiBold", fontSize: 13 },
  sectionRow: {
    marginTop: 18,
    marginBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  sectionTitle: { fontFamily: "Faustina_700Bold", fontSize: 18 },
  link: { fontFamily: "Faustina_700Bold", fontSize: 12.5 },
  loading: { paddingVertical: 40, alignItems: "center" },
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
  catCard: { borderRadius: 24, borderWidth: 1, padding: 13 },
  catTop: { flexDirection: "row", alignItems: "center", gap: 9 },
  catIcon: {
    width: 48,
    height: 48,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  emoji: { fontSize: 24 },
  catName: { fontFamily: "Faustina_700Bold", fontSize: 15.5 },
  catSub: { marginTop: 2, fontFamily: "Faustina_400Regular", fontSize: 12 },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  childBox: { marginTop: 12, borderRadius: 18, padding: 8, gap: 6 },
  childRow: {
    minHeight: 38,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 6,
  },
  childIcon: {
    width: 30,
    height: 30,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  childEmoji: { fontSize: 17 },
  childName: { flex: 1, fontFamily: "Faustina_600SemiBold", fontSize: 13 },
  childDelete: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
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
