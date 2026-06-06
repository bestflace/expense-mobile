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
  getGroupWallets,
  updateGroupWallet,
  GroupWallet,
  GroupWalletType,
} from "../../services/groupFinance";
import {
  commonStyles,
  getErrMsg,
  getGroupUi,
  getShadow,
  GREEN,
  WALLET_ICON_OPTIONS,
  normalizeColor,
  normalizeIcon,
} from "./groupUi";
import IconBubble from "../../components/fintech/IconBubble";
import {
  ColorPickerRow,
  IconPickerRow,
} from "../../components/fintech/PickerRow";

type Rt = RouteProp<GroupStackParamList, "EditGroupWallet">;

function formatMoney(value: string) {
  const n = Number(value || 0);
  if (!n) return "0 đ";
  return n.toLocaleString("vi-VN") + " đ";
}

export default function EditGroupWalletScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<Rt>();
  const insets = useSafeAreaInsets();

  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getGroupUi(isDark), [isDark]);
  const shadow = getShadow(isDark);

  const { groupId, walletId } = route.params;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [balance, setBalance] = useState("0");
  const [type, setType] = useState<GroupWalletType>("standard");
  const [icon, setIcon] = useState("wallet-outline");
  const [color, setColor] = useState(GREEN);

  const load = useCallback(async () => {
    try {
      setLoading(true);

      const wallets = await getGroupWallets(groupId);
      const wallet = Array.isArray(wallets)
        ? wallets.find((item: GroupWallet) => item.id === walletId)
        : null;

      if (!wallet) {
        Toast.show({
          type: "error",
          text1: "Không tìm thấy ví nhóm",
        });
        nav.goBack();
        return;
      }

      setName(wallet.name || "");
      setDescription(wallet.description || "");
      setBalance(String(wallet.balance ?? 0));
      setType((wallet.type || "standard") as GroupWalletType);
      setIcon(normalizeIcon(wallet.icon, "wallet-outline"));
      setColor(normalizeColor(wallet.color, GREEN));
    } catch (e) {
      Toast.show({ type: "error", text1: getErrMsg(e) });
      nav.goBack();
    } finally {
      setLoading(false);
    }
  }, [groupId, walletId, nav]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onSubmit = async () => {
    const cleanName = name.trim();

    if (!cleanName) {
      return Alert.alert("Thiếu tên ví", "Vui lòng nhập tên ví nhóm.");
    }

    try {
      setSaving(true);

      await updateGroupWallet(groupId, walletId, {
        name: cleanName,
        description: description.trim() || undefined,
        type,
        icon,
        color,
      });

      Toast.show({
        type: "success",
        text1: "Đã cập nhật ví nhóm",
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
              Chỉnh sửa ví
            </Text>
            <Text style={[commonStyles.h2, { color: ui.muted }]}>
              Cập nhật thông tin, màu sắc và icon hiển thị của ví nhóm.
            </Text>
          </View>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={GREEN} />
            <Text style={[styles.loadingText, { color: ui.muted }]}>
              Đang tải ví nhóm...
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
                  Số dư ví nhóm
                </Text>

                <Text style={[styles.previewAmount, { color: ui.text }]}>
                  {formatMoney(balance)}
                </Text>

                <Text
                  style={[styles.previewDesc, { color: ui.muted }]}
                  numberOfLines={1}
                >
                  {name.trim() || "Tên ví"} • {type}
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
                Tên ví
              </Text>

              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Ví gia đình"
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
                Mô tả
              </Text>

              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Mô tả ngắn về ví này"
                placeholderTextColor={ui.muted}
                multiline
                textAlignVertical="top"
                style={[
                  commonStyles.textArea,
                  {
                    backgroundColor: ui.input,
                    borderColor: ui.border,
                    color: ui.text,
                  },
                ]}
              />

              <Text style={[commonStyles.label, { color: ui.text }]}>
                Số dư hiện tại
              </Text>

              <View
                style={[
                  styles.lockedBalanceBox,
                  {
                    backgroundColor: ui.input,
                    borderColor: ui.border,
                  },
                ]}
              >
                <View style={styles.lockedBalanceLeft}>
                  <Ionicons
                    name="lock-closed-outline"
                    size={17}
                    color={GREEN}
                  />
                  <Text style={[styles.lockedBalanceText, { color: ui.text }]}>
                    {formatMoney(balance)}
                  </Text>
                </View>

                <Text style={[styles.lockedBalanceHint, { color: ui.muted }]}>
                  Tự cập nhật
                </Text>
              </View>

              <Text style={[styles.balanceNote, { color: ui.muted }]}>
                Số dư ví nhóm được hệ thống tự tính từ giao dịch nhóm và quỹ
                đóng góp, không chỉnh sửa thủ công tại đây.
              </Text>

              <Text style={[commonStyles.label, { color: ui.text }]}>
                Loại ví
              </Text>

              <View style={styles.chipWrap}>
                {(
                  [
                    "standard",
                    "cash",
                    "bank",
                    "savings",
                    "fund",
                    "other",
                  ] as GroupWalletType[]
                ).map((item) => (
                  <Pressable
                    key={item}
                    onPress={() => setType(item)}
                    style={[
                      styles.typeChip,
                      {
                        backgroundColor:
                          type === item ? "rgba(78,236,165,0.24)" : ui.input,
                        borderColor: type === item ? GREEN : ui.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.typeChipText,
                        { color: type === item ? GREEN : ui.text },
                      ]}
                    >
                      {item}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <IconPickerRow
                label="Icon ví"
                value={icon}
                options={WALLET_ICON_OPTIONS}
                onChange={setIcon}
                ui={ui}
              />

              <ColorPickerRow
                label="Màu ví"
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
                  Icon và màu ví sẽ được dùng trong giao dịch, ngân sách và quỹ
                  đóng góp.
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
  typeChip: {
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  typeChipText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 12,
    textTransform: "capitalize",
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
  lockedBalanceBox: {
    marginTop: 8,
    height: 46,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },

  lockedBalanceLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  lockedBalanceText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 14,
  },

  lockedBalanceHint: {
    fontFamily: "Faustina_700Bold",
    fontSize: 11.5,
  },

  balanceNote: {
    marginTop: 6,
    fontFamily: "Faustina_400Regular",
    fontSize: 11.5,
    lineHeight: 16,
  },
});
