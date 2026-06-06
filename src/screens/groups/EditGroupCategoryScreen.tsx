import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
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

import type { GroupStackParamList } from "../../app/GroupStack";
import { useTheme } from "../../theme/ThemeContext";
import {
  getGroupCategories,
  updateGroupCategory,
  GroupCategory,
  GroupCategoryType,
} from "../../services/groupFinance";
import {
  commonStyles,
  CATEGORY_ICON_OPTIONS,
  getErrMsg,
  getGroupUi,
  getShadow,
  GREEN,
  normalizeColor,
  normalizeIcon,
} from "./groupUi";
import IconBubble from "../../components/fintech/IconBubble";
import {
  ColorPickerRow,
  IconPickerRow,
} from "../../components/fintech/PickerRow";

type Rt = RouteProp<GroupStackParamList, "EditGroupCategory">;

export default function EditGroupCategoryScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<Rt>();
  const insets = useSafeAreaInsets();

  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getGroupUi(isDark), [isDark]);
  const shadow = getShadow(isDark);

  const { groupId, categoryId } = route.params;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [type, setType] = useState<GroupCategoryType>("expense");
  const [icon, setIcon] = useState("cart-outline");
  const [color, setColor] = useState("#F97316");

  const isIncome = type === "income";

  const load = useCallback(async () => {
    try {
      setLoading(true);

      const categories = await getGroupCategories(groupId);
      const category = Array.isArray(categories)
        ? categories.find((item: GroupCategory) => item.id === categoryId)
        : null;

      if (!category) {
        Toast.show({
          type: "error",
          text1: "Không tìm thấy danh mục nhóm",
        });
        nav.goBack();
        return;
      }

      setName(category.name || "");
      setType(category.type || "expense");
      setIcon(
        normalizeIcon(
          category.icon,
          category.type === "income" ? "cash-outline" : "cart-outline",
        ),
      );
      setColor(
        normalizeColor(
          category.color,
          category.type === "income" ? GREEN : "#F97316",
        ),
      );
    } catch (e) {
      Toast.show({ type: "error", text1: getErrMsg(e) });
      nav.goBack();
    } finally {
      setLoading(false);
    }
  }, [groupId, categoryId, nav]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const changeType = (next: GroupCategoryType) => {
    setType(next);

    if (next === "income") {
      setIcon("cash-outline");
      setColor(GREEN);
    } else {
      setIcon("cart-outline");
      setColor("#F97316");
    }
  };

  const onSubmit = async () => {
    const cleanName = name.trim();

    if (!cleanName) {
      return Alert.alert("Thiếu tên danh mục", "Vui lòng nhập tên danh mục.");
    }

    try {
      setSaving(true);

      await updateGroupCategory(groupId, categoryId, {
        name: cleanName,
        type,
        icon,
        color,
      });

      Toast.show({
        type: "success",
        text1: "Đã cập nhật danh mục",
      });

      nav.goBack();
    } catch (e) {
      Toast.show({
        type: "error",
        text1: getErrMsg(e),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[commonStyles.root, { backgroundColor: ui.bg }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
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
              Chỉnh sửa danh mục
            </Text>
            <Text style={[commonStyles.h2, { color: ui.muted }]}>
              Cập nhật tên, loại, icon và màu của danh mục nhóm.
            </Text>
          </View>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={GREEN} />
            <Text style={[styles.loadingText, { color: ui.muted }]}>
              Đang tải danh mục...
            </Text>
          </View>
        ) : (
          <>
            <View
              style={[
                styles.previewCard,
                { backgroundColor: ui.card, borderColor: ui.border },
                shadow,
              ]}
            >
              <IconBubble icon={icon} color={color} size={60} />

              <View style={{ flex: 1 }}>
                <Text style={[styles.previewLabel, { color: ui.muted }]}>
                  {isIncome ? "Danh mục thu nhập" : "Danh mục chi tiêu"}
                </Text>

                <Text
                  style={[styles.previewTitle, { color: ui.text }]}
                  numberOfLines={1}
                >
                  {name.trim() || "Tên danh mục"}
                </Text>

                <Text style={[styles.previewDesc, { color: ui.muted }]}>
                  Màu và icon này sẽ hiển thị trong giao dịch nhóm.
                </Text>
              </View>
            </View>

            <View
              style={[
                commonStyles.card,
                { backgroundColor: ui.card, borderColor: ui.border },
                shadow,
              ]}
            >
              <Text style={[commonStyles.label, { color: ui.text }]}>
                Tên danh mục
              </Text>

              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Ăn uống"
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
                Loại danh mục
              </Text>

              <View style={styles.typeRow}>
                <TypeButton
                  label="Chi tiêu"
                  icon="arrow-up-circle-outline"
                  active={type === "expense"}
                  color="#F97316"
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

              <IconPickerRow
                label="Icon danh mục"
                value={icon}
                options={CATEGORY_ICON_OPTIONS}
                onChange={setIcon}
                ui={ui}
              />

              <ColorPickerRow
                label="Màu danh mục"
                value={color}
                onChange={setColor}
                ui={ui}
              />

              <View style={[styles.hintBox, { backgroundColor: `${GREEN}14` }]}>
                <Ionicons
                  name="information-circle-outline"
                  size={16}
                  color={GREEN}
                />
                <Text style={[styles.hintText, { color: ui.muted }]}>
                  Nếu đổi loại danh mục, hệ thống sẽ dùng danh mục này cho nhóm
                  thu/chi tương ứng.
                </Text>
              </View>

              <Pressable
                disabled={saving}
                onPress={onSubmit}
                style={[
                  commonStyles.primaryBtn,
                  {
                    marginTop: 20,
                    backgroundColor: GREEN,
                    opacity: saving ? 0.65 : 1,
                  },
                ]}
              >
                {saving ? (
                  <ActivityIndicator color="#063B2B" />
                ) : (
                  <>
                    <Ionicons name="save-outline" size={18} color="#063B2B" />
                    <Text style={commonStyles.primaryBtnText}>
                      Lưu thay đổi
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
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

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  center: {
    minHeight: 360,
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
    lineHeight: 17,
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
});
