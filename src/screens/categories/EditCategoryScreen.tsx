import React, { useEffect, useMemo, useState } from "react";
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
import { useNavigation, useRoute } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

import SelectModal from "../../components/SelectModal";
import {
  CATEGORY_COLORS,
  CATEGORY_ICONS,
} from "../../constants/categoryPicker";
import {
  Category,
  updateCategory,
  fetchAllCategories,
} from "../../services/categories";
import { useTheme } from "../../theme/ThemeContext";

const GREEN = "#4EECA5";
const ORANGE = "#F97316";
const RED = "#EF4444";

type CategoryType = "income" | "expense";

function getErrMsg(e: any) {
  return (
    e?.response?.data?.message ||
    e?.response?.data?.error ||
    e?.message ||
    "Có lỗi xảy ra"
  );
}

function getTypeLabel(type?: CategoryType | "") {
  if (type === "income") return "Thu nhập";
  if (type === "expense") return "Chi tiêu";
  return "Chọn loại";
}

function getTypeColor(type?: CategoryType | "") {
  if (type === "income") return GREEN;
  if (type === "expense") return ORANGE;
  return GREEN;
}

export default function EditCategoryScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();

  const { mode } = useTheme();
  const isDark = mode === "dark";

  const ui = useMemo(
    () =>
      !isDark
        ? {
            bg: "#F3F6F5",
            card: "#FFFFFF",
            input: "#EEF3F1",
            text: "#0F172A",
            muted: "rgba(15,23,42,0.58)",
            subtle: "rgba(15,23,42,0.35)",
            border: "rgba(15,23,42,0.08)",
            danger: RED,
          }
        : {
            bg: "#020617",
            card: "rgba(15,23,42,0.96)",
            input: "rgba(30,41,59,0.92)",
            text: "rgba(248,250,252,0.98)",
            muted: "rgba(148,163,184,0.86)",
            subtle: "rgba(148,163,184,0.58)",
            border: "rgba(148,163,184,0.25)",
            danger: "#F97373",
          },
    [isDark],
  );

  const shadow = isDark ? styles.darkShadow : styles.shadow;

  const cat: Category | undefined = route.params?.cat;
  const isChild = cat?.parentCategoryId != null;

  const [saving, setSaving] = useState(false);
  const [loadingParents, setLoadingParents] = useState(false);

  const [name, setName] = useState(String(cat?.name ?? ""));
  const [type, setType] = useState<CategoryType | "">(cat?.type ?? "");
  const [iconKey, setIconKey] = useState<string | null>(
    cat?.icon ?? CATEGORY_ICONS[0]?.icon ?? null,
  );
  const [color, setColor] = useState<string | null>(
    cat?.color ?? (cat?.type === "income" ? GREEN : ORANGE),
  );

  const [all, setAll] = useState<Category[]>([]);
  const [parentId, setParentId] = useState<any>(cat?.parentCategoryId ?? null);
  const [picker, setPicker] = useState<null | "type" | "parent">(null);

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        setLoadingParents(true);
        const cats = await fetchAllCategories().catch(() => []);
        if (!alive) return;
        setAll(Array.isArray(cats) ? cats : []);
      } finally {
        if (alive) setLoadingParents(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!isChild) setParentId(null);
  }, [isChild, type]);

  const typeItems = useMemo(
    () => [
      { label: "Thu nhập", value: "income" },
      { label: "Chi tiêu", value: "expense" },
    ],
    [],
  );

  const parentItems = useMemo(() => {
    if (!type) return [];

    return all
      .filter(
        (c: any) =>
          c.type === type &&
          c.parentCategoryId == null &&
          String(c.id) !== String(cat?.id),
      )
      .map((c: any) => ({ label: c.name, value: c.id }));
  }, [all, type, cat?.id]);

  const parentLabel = useMemo(() => {
    if (!parentId) return "";
    return (
      parentItems.find((x) => String(x.value) === String(parentId))?.label ?? ""
    );
  }, [parentItems, parentId]);

  const typeColor = color || getTypeColor(type);
  const selectedIcon = iconKey || CATEGORY_ICONS[0]?.icon || "💸";

  const onSave = async () => {
    if (!cat?.id) return;

    const cleanName = name.trim();

    if (!cleanName) {
      return Alert.alert("Thiếu thông tin", "Vui lòng nhập tên danh mục");
    }

    if (!type) {
      return Alert.alert("Thiếu thông tin", "Vui lòng chọn loại danh mục");
    }

    if (isChild && !parentId) {
      return Alert.alert("Thiếu thông tin", "Vui lòng chọn danh mục cha");
    }

    try {
      setSaving(true);

      await updateCategory(cat.id, {
        name: cleanName,
        type,
        parentCategoryId: isChild ? parentId : null,
        icon: selectedIcon,
        color: typeColor,
      });

      Toast.show({
        type: "success",
        text1: "Đã lưu thay đổi",
      });

      nav.goBack();
    } catch (e) {
      Alert.alert("Không thể lưu", getErrMsg(e));
    } finally {
      setSaving(false);
    }
  };

  if (!cat) {
    return (
      <View
        style={[
          styles.root,
          {
            backgroundColor: ui.bg,
            paddingTop: insets.top,
            alignItems: "center",
            justifyContent: "center",
          },
        ]}
      >
        <Text style={[styles.emptyTitle, { color: ui.text }]}>
          Thiếu dữ liệu danh mục
        </Text>
        <Pressable
          onPress={() => nav.goBack()}
          style={[styles.centerBackBtn, { backgroundColor: GREEN }]}
        >
          <Text style={styles.centerBackText}>Quay lại</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: ui.bg }]}>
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
              Chỉnh sửa danh mục
            </Text>
            <Text style={[styles.h2, { color: ui.muted }]}>
              Cập nhật tên, loại, icon và màu hiển thị.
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
                backgroundColor: `${typeColor}22`,
                borderColor: `${typeColor}44`,
              },
            ]}
          >
            <Text style={styles.previewEmoji}>{selectedIcon}</Text>
          </View>

          <View style={{ flex: 1 }}>
            <Text style={[styles.previewLabel, { color: ui.muted }]}>
              {isChild ? "Danh mục con" : "Danh mục cha"} • {getTypeLabel(type)}
            </Text>

            <Text
              style={[styles.previewTitle, { color: ui.text }]}
              numberOfLines={1}
            >
              {name.trim() || "Tên danh mục"}
            </Text>

            <Text style={[styles.previewDesc, { color: ui.muted }]}>
              {isChild
                ? `Thuộc ${parentLabel || "chưa chọn danh mục cha"}`
                : "Danh mục cấp cao"}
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
          <Text style={[styles.label, { color: ui.text }]}>Tên danh mục</Text>
          <View
            style={[
              styles.inputBox,
              { backgroundColor: ui.input, borderColor: ui.border },
            ]}
          >
            <Ionicons name="text-outline" size={17} color={GREEN} />
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Nhập tên danh mục"
              placeholderTextColor={ui.muted}
              style={[styles.input, { color: ui.text }]}
            />
          </View>

          <View style={styles.twoCols}>
            <FieldBox
              label="Loại"
              value={getTypeLabel(type)}
              placeholder="Chọn loại"
              icon={
                type === "income"
                  ? "trending-up-outline"
                  : "trending-down-outline"
              }
              color={getTypeColor(type)}
              ui={ui}
              onPress={() => setPicker("type")}
            />

            {isChild ? (
              <FieldBox
                label="Danh mục cha"
                value={parentLabel}
                placeholder={
                  loadingParents ? "Đang tải..." : "Chọn danh mục cha"
                }
                icon="folder-outline"
                color={GREEN}
                ui={ui}
                disabled={!type || loadingParents}
                onPress={() => setPicker("parent")}
              />
            ) : (
              <ReadonlyBox
                label="Cấp danh mục"
                value="Danh mục cha"
                icon="layers-outline"
                color={GREEN}
                ui={ui}
              />
            )}
          </View>

          <Text style={[styles.label, { color: ui.text, marginTop: 16 }]}>
            Icon
          </Text>

          <View
            style={[
              styles.pickerPanel,
              { backgroundColor: ui.input, borderColor: ui.border },
            ]}
          >
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.iconRail}
            >
              {CATEGORY_ICONS.map((item) => {
                const active = item.icon === selectedIcon;

                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setIconKey(item.icon)}
                    style={[
                      styles.iconPill,
                      {
                        backgroundColor: active ? `${typeColor}24` : ui.card,
                        borderColor: active ? typeColor : ui.border,
                      },
                    ]}
                  >
                    <Text style={styles.iconEmoji}>{item.icon}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <Text style={[styles.label, { color: ui.text, marginTop: 16 }]}>
            Màu sắc
          </Text>

          <View
            style={[
              styles.pickerPanel,
              { backgroundColor: ui.input, borderColor: ui.border },
            ]}
          >
            <View style={styles.colorGrid}>
              {CATEGORY_COLORS.slice(0, 18).map((item) => {
                const active = item === typeColor;

                return (
                  <Pressable
                    key={item}
                    onPress={() => setColor(item)}
                    style={[
                      styles.colorDotOuter,
                      {
                        borderColor: active ? item : "transparent",
                        backgroundColor: active ? `${item}20` : "transparent",
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.colorDot,
                        {
                          backgroundColor: item,
                          borderColor: isDark
                            ? "rgba(255,255,255,0.14)"
                            : "rgba(15,23,42,0.08)",
                        },
                      ]}
                    />
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={[styles.hintBox, { backgroundColor: `${GREEN}14` }]}>
            <Ionicons name="sparkles-outline" size={16} color={GREEN} />
            <Text style={[styles.hintText, { color: ui.muted }]}>
              Thay đổi này sẽ ảnh hưởng đến cách danh mục hiển thị trong giao
              dịch và báo cáo.
            </Text>
          </View>

          <View style={styles.bottomRow}>
            <Pressable
              onPress={() => nav.goBack()}
              style={[
                styles.secondaryBtn,
                { backgroundColor: ui.input, borderColor: ui.border },
              ]}
            >
              <Text style={[styles.secondaryText, { color: ui.text }]}>
                Hủy
              </Text>
            </Pressable>

            <Pressable
              disabled={saving}
              onPress={onSave}
              style={[
                styles.primaryBtn,
                { backgroundColor: GREEN, opacity: saving ? 0.65 : 1 },
              ]}
            >
              {saving ? (
                <ActivityIndicator color="#063B2B" />
              ) : (
                <>
                  <Ionicons name="save-outline" size={18} color="#063B2B" />
                  <Text style={styles.primaryText}>Lưu thay đổi</Text>
                </>
              )}
            </Pressable>
          </View>
        </View>

        <SelectModal
          visible={picker === "type"}
          title="Chọn loại danh mục"
          items={typeItems}
          selectedValue={type}
          onClose={() => setPicker(null)}
          onPick={(v) => {
            setType(v);
            if (v === "income") setColor(GREEN);
            if (v === "expense") setColor(ORANGE);
            if (isChild) setParentId(null);
            setPicker(null);
          }}
        />

        <SelectModal
          visible={picker === "parent"}
          title="Chọn danh mục cha"
          items={parentItems}
          selectedValue={parentId}
          onClose={() => setPicker(null)}
          onPick={(v) => {
            setParentId(v);
            setPicker(null);
          }}
        />
      </ScrollView>
    </View>
  );
}

function ReadonlyBox({
  label,
  value,
  icon,
  color,
  ui,
}: {
  label: string;
  value: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  color: string;
  ui: any;
}) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={[styles.label, { color: ui.text }]}>{label}</Text>

      <View
        style={[
          styles.selectBox,
          { backgroundColor: ui.input, borderColor: ui.border },
        ]}
      >
        <Ionicons name={icon} size={16} color={color} />
        <Text style={[styles.selectText, { color: ui.text }]} numberOfLines={1}>
          {value}
        </Text>
        <Ionicons name="lock-closed-outline" size={13} color={ui.subtle} />
      </View>
    </View>
  );
}

function FieldBox({
  label,
  value,
  placeholder,
  icon,
  color,
  ui,
  onPress,
  disabled,
}: {
  label: string;
  value: string;
  placeholder: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  color: string;
  ui: any;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={[styles.label, { color: ui.text }]}>{label}</Text>

      <Pressable
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.selectBox,
          {
            backgroundColor: ui.input,
            borderColor: ui.border,
            opacity: disabled ? 0.55 : pressed ? 0.9 : 1,
          },
        ]}
      >
        <Ionicons name={icon} size={16} color={color} />
        <Text
          style={[styles.selectText, { color: value ? ui.text : ui.muted }]}
          numberOfLines={1}
        >
          {value || placeholder}
        </Text>
        <Ionicons name="chevron-down" size={15} color={ui.muted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  backBtn: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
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
    width: 62,
    height: 62,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  previewEmoji: {
    fontSize: 32,
  },
  previewLabel: {
    fontFamily: "Faustina_500Medium",
    fontSize: 12.5,
  },
  previewTitle: {
    marginTop: 3,
    fontFamily: "Faustina_700Bold",
    fontSize: 22,
    letterSpacing: -0.4,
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
  label: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13,
    marginBottom: 8,
  },
  inputBox: {
    height: 46,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  input: {
    flex: 1,
    fontFamily: "Faustina_700Bold",
    fontSize: 13.5,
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
  pickerPanel: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 10,
  },
  iconRail: {
    gap: 9,
    paddingRight: 4,
  },
  iconPill: {
    width: 48,
    height: 48,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  iconEmoji: {
    fontSize: 25,
  },
  colorGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  colorDotOuter: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  colorDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
  },
  hintBox: {
    marginTop: 16,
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
  bottomRow: {
    marginTop: 18,
    flexDirection: "row",
    gap: 12,
  },
  secondaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13.5,
  },
  primaryBtn: {
    flex: 1.4,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 7,
  },
  primaryText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13.5,
    color: "#063B2B",
  },
  emptyTitle: {
    fontFamily: "Faustina_700Bold",
    fontSize: 17,
  },
  centerBackBtn: {
    marginTop: 14,
    height: 40,
    borderRadius: 20,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  centerBackText: {
    fontFamily: "Faustina_700Bold",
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
