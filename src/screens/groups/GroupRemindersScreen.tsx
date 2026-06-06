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

import type { GroupStackParamList } from "../../app/GroupStack";
import { useTheme } from "../../theme/ThemeContext";
import {
  deactivateGroupReminder,
  getGroupReminders,
  GroupReminder,
  sendGroupReminderNow,
} from "../../services/groupReminder";
import {
  commonStyles,
  getErrMsg,
  getGroupUi,
  getShadow,
  GREEN,
} from "./groupUi";
import IconBubble from "../../components/fintech/IconBubble";

type Rt = RouteProp<GroupStackParamList, "GroupReminders">;

function formatDateTime(value?: string) {
  if (!value) return "";

  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;

  return `${String(d.getDate()).padStart(2, "0")}/${String(
    d.getMonth() + 1,
  ).padStart(2, "0")}/${d.getFullYear()} ${String(d.getHours()).padStart(
    2,
    "0",
  )}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function getFrequencyLabel(item: GroupReminder) {
  if (!item.isRecurring) return "Một lần";

  if (item.frequency === "daily") return "Hằng ngày";
  if (item.frequency === "weekly") return "Hằng tuần";
  if (item.frequency === "monthly") return "Hằng tháng";

  return "Có lặp";
}

export default function GroupRemindersScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<Rt>();
  const insets = useSafeAreaInsets();

  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getGroupUi(isDark), [isDark]);
  const shadow = getShadow(isDark);

  const { groupId, groupName, myRole } = route.params;
  const isOwner = myRole === "owner";

  const [items, setItems] = useState<GroupReminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [sendingId, setSendingId] = useState<number | null>(null);

  const activeCount = items.filter((item) => item.isActive).length;
  const recurringCount = items.filter((item) => item.isRecurring).length;

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getGroupReminders(groupId);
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

  const onSendNow = async (item: GroupReminder) => {
    try {
      setSendingId(item.id);
      await sendGroupReminderNow(groupId, item.id);
      Toast.show({ type: "success", text1: "Đã gửi nhắc nhở đến thành viên" });
    } catch (e) {
      Toast.show({ type: "error", text1: getErrMsg(e) });
    } finally {
      setSendingId(null);
    }
  };

  const onDeactivate = (item: GroupReminder) => {
    Alert.alert("Tắt nhắc nhở", `Tắt nhắc nhở "${item.title}"?`, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Tắt",
        style: "destructive",
        onPress: async () => {
          try {
            await deactivateGroupReminder(groupId, item.id);
            Toast.show({ type: "success", text1: "Đã tắt nhắc nhở" });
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
              Nhắc nhở nhóm
            </Text>
            <Text
              style={[commonStyles.h2, { color: ui.muted }]}
              numberOfLines={1}
            >
              {groupName || "Lịch nhắc cho thành viên"}
            </Text>
          </View>

          {isOwner && (
            <Pressable
              onPress={() => nav.navigate("CreateGroupReminder", { groupId })}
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
          <View style={styles.heroIcon}>
            <Ionicons name="alarm-outline" size={24} color="#063B2B" />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={[styles.heroLabel, { color: ui.muted }]}>
              Lịch nhắc đang hoạt động
            </Text>
            <Text style={[styles.heroValue, { color: ui.text }]}>
              {activeCount} nhắc nhở hoạt động
            </Text>

            <View style={styles.heroStats}>
              <View
                style={[
                  styles.statChip,
                  { backgroundColor: "rgba(78,236,165,0.16)" },
                ]}
              >
                <Text style={[styles.statText, { color: ui.text }]}>
                  Lặp {recurringCount}
                </Text>
              </View>

              <View style={[styles.statChip, { backgroundColor: ui.input }]}>
                <Text style={[styles.statText, { color: ui.text }]}>
                  Một lần {activeCount - recurringCount}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <Text style={[commonStyles.sectionTitle, { color: ui.text }]}>
          Danh sách nhắc nhở
        </Text>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={GREEN} />
            <Text style={[styles.loadingText, { color: ui.muted }]}>
              Đang tải nhắc nhở...
            </Text>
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
                <View
                  style={[
                    styles.emptyIcon,
                    { backgroundColor: ui.card, borderColor: ui.border },
                    shadow,
                  ]}
                >
                  <Ionicons name="alarm-outline" size={58} color={GREEN} />
                </View>

                <Text style={[styles.emptyTitle, { color: ui.text }]}>
                  Chưa có nhắc nhở
                </Text>

                <Text style={[styles.emptyDesc, { color: ui.muted }]}>
                  Owner có thể tạo nhắc nhở đóng quỹ, cập nhật giao dịch hoặc
                  họp nhóm.
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const isActive = item.isActive;
              const color = isActive ? GREEN : ui.subtle;

              return (
                <View
                  style={[
                    styles.card,
                    {
                      backgroundColor: ui.card,
                      borderColor: isActive ? `${GREEN}55` : ui.border,
                    },
                    shadow,
                  ]}
                >
                  <IconBubble
                    icon={item.isRecurring ? "repeat-outline" : "alarm-outline"}
                    color={color}
                    size={48}
                  />

                  <View style={{ flex: 1 }}>
                    <View style={styles.cardTop}>
                      <Text
                        style={[styles.title, { color: ui.text }]}
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>

                      <View
                        style={[
                          styles.statusPill,
                          {
                            backgroundColor: isActive
                              ? "rgba(78,236,165,0.16)"
                              : ui.input,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusText,
                            { color: isActive ? GREEN : ui.muted },
                          ]}
                        >
                          {isActive ? "active" : "off"}
                        </Text>
                      </View>
                    </View>

                    <Text
                      style={[styles.desc, { color: ui.muted }]}
                      numberOfLines={2}
                    >
                      {item.message || "Không có nội dung"}
                    </Text>

                    <View style={styles.metaRow}>
                      <View
                        style={[styles.metaChip, { backgroundColor: ui.input }]}
                      >
                        <Ionicons
                          name="calendar-outline"
                          size={12}
                          color={GREEN}
                        />
                        <Text style={[styles.metaText, { color: ui.text }]}>
                          {formatDateTime(item.remindAt)}
                        </Text>
                      </View>

                      <View
                        style={[styles.metaChip, { backgroundColor: ui.input }]}
                      >
                        <Ionicons
                          name="repeat-outline"
                          size={12}
                          color={GREEN}
                        />
                        <Text style={[styles.metaText, { color: ui.text }]}>
                          {getFrequencyLabel(item)}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {isOwner && (
                    <View style={styles.actions}>
                      <Pressable
                        disabled={sendingId === item.id || !item.isActive}
                        onPress={() => onSendNow(item)}
                        style={[
                          styles.actionBtn,
                          {
                            backgroundColor: item.isActive
                              ? "rgba(78,236,165,0.16)"
                              : ui.input,
                          },
                        ]}
                      >
                        {sendingId === item.id ? (
                          <ActivityIndicator size="small" color={GREEN} />
                        ) : (
                          <Ionicons
                            name="paper-plane-outline"
                            size={17}
                            color={item.isActive ? GREEN : ui.muted}
                          />
                        )}
                      </Pressable>

                      <Pressable
                        disabled={!item.isActive}
                        onPress={() => onDeactivate(item)}
                        style={[
                          styles.actionBtn,
                          { backgroundColor: "rgba(239,68,68,0.12)" },
                        ]}
                      >
                        <Ionicons
                          name="close-outline"
                          size={18}
                          color={ui.danger}
                        />
                      </Pressable>
                    </View>
                  )}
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
    borderRadius: 26,
    borderWidth: 1,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: 20,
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
    fontSize: 18,
  },
  heroStats: {
    marginTop: 9,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },
  statChip: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  statText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 11,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    marginTop: 10,
    fontFamily: "Faustina_500Medium",
    fontSize: 13,
  },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 13,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  title: {
    flex: 1,
    fontFamily: "Faustina_700Bold",
    fontSize: 15,
  },
  statusPill: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 10.5,
    textTransform: "capitalize",
  },
  desc: {
    marginTop: 4,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
    lineHeight: 17,
  },
  metaRow: {
    marginTop: 8,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },
  metaChip: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 10.5,
  },
  actions: {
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
    fontFamily: "Faustina_400Regular",
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
});
