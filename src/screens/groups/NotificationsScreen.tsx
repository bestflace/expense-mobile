import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

import { useTheme } from "../../theme/ThemeContext";
import {
  AppNotification,
  getMyNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../../services/notifications";
import {
  commonStyles,
  getErrMsg,
  getGroupUi,
  getShadow,
  GREEN,
} from "./groupUi";
import IconBubble from "../../components/fintech/IconBubble";

function formatTime(value?: string) {
  if (!value) return "";

  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";

  return `${String(d.getDate()).padStart(2, "0")}/${String(
    d.getMonth() + 1,
  ).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes(),
  ).padStart(2, "0")}`;
}

function getNotificationVisual(item: AppNotification, ui: any) {
  const action = item.metadata?.action;

  if (action === "group_invitation" || item.type === "group") {
    return {
      icon: "people-outline",
      color: GREEN,
      label: "Lời mời nhóm",
    };
  }

  if (action === "group_reminder" || item.type === "reminder") {
    return {
      icon: "alarm-outline",
      color: "#F59E0B",
      label: "Nhắc nhở",
    };
  }

  if (action === "budget_warning") {
    return {
      icon: "pie-chart-outline",
      color: "#EF4444",
      label: "Ngân sách",
    };
  }

  return {
    icon: "notifications-outline",
    color: ui.muted,
    label: "Thông báo",
  };
}

export default function NotificationsScreen() {
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();

  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getGroupUi(isDark), [isDark]);
  const shadow = getShadow(isDark);

  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);

  const unreadCount = items.filter((item) => !item.isRead).length;

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getMyNotifications({ limit: 100 });
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      Toast.show({ type: "error", text1: getErrMsg(e) });
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onRead = async (item: AppNotification) => {
    try {
      if (!item.isRead) {
        await markNotificationAsRead(item.id);
      }

      const action = item.metadata?.action;

      if (action === "group_invitation") {
        nav.navigate("GroupInvitations");
        return;
      }

      if (action === "group_reminder" && item.metadata?.groupId) {
        nav.navigate("GroupDetail", {
          groupId: Number(item.metadata.groupId),
        });
        return;
      }

      load();
    } catch (e) {
      Toast.show({ type: "error", text1: getErrMsg(e) });
    }
  };

  const onReadAll = async () => {
    try {
      setMarkingAll(true);
      await markAllNotificationsAsRead();
      Toast.show({ type: "success", text1: "Đã đọc tất cả thông báo" });
      load();
    } catch (e) {
      Toast.show({ type: "error", text1: getErrMsg(e) });
    } finally {
      setMarkingAll(false);
    }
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
            <Text style={[commonStyles.h1, { color: ui.text }]}>Thông báo</Text>
            <Text style={[commonStyles.h2, { color: ui.muted }]}>
              Lời mời nhóm, nhắc nhở và cập nhật tài chính
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.heroCard,
            { backgroundColor: ui.card, borderColor: ui.border },
            shadow,
          ]}
        >
          <View style={styles.heroIcon}>
            <Ionicons name="notifications-outline" size={24} color="#063B2B" />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={[styles.heroLabel, { color: ui.muted }]}>
              Trung tâm thông báo
            </Text>
            <Text style={[styles.heroValue, { color: ui.text }]}>
              {unreadCount} thông báo chưa đọc
            </Text>
          </View>

          <Pressable
            disabled={markingAll || unreadCount === 0}
            onPress={onReadAll}
            style={[
              styles.readAllBtn,
              {
                backgroundColor: unreadCount > 0 ? GREEN : ui.input,
                opacity: markingAll ? 0.7 : 1,
              },
            ]}
          >
            {markingAll ? (
              <ActivityIndicator size="small" color="#063B2B" />
            ) : (
              <Text
                style={[
                  styles.readAllText,
                  { color: unreadCount > 0 ? "#063B2B" : ui.muted },
                ]}
              >
                Đọc hết
              </Text>
            )}
          </Pressable>
        </View>

        <Text style={[commonStyles.sectionTitle, { color: ui.text }]}>
          Gần đây
        </Text>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={GREEN} />
            <Text style={[styles.loadingText, { color: ui.muted }]}>
              Đang tải thông báo...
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
                  <Ionicons
                    name="notifications-off-outline"
                    size={56}
                    color={GREEN}
                  />
                </View>

                <Text style={[styles.emptyTitle, { color: ui.text }]}>
                  Chưa có thông báo
                </Text>

                <Text style={[styles.emptyDesc, { color: ui.muted }]}>
                  Lời mời vào nhóm và nhắc nhở sẽ hiển thị tại đây.
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const visual = getNotificationVisual(item, ui);

              return (
                <Pressable
                  onPress={() => onRead(item)}
                  style={({ pressed }) => [
                    styles.card,
                    {
                      backgroundColor: item.isRead ? ui.card : `${GREEN}12`,
                      borderColor: item.isRead ? ui.border : `${GREEN}55`,
                      opacity: pressed ? 0.92 : 1,
                    },
                    shadow,
                  ]}
                >
                  <IconBubble
                    icon={visual.icon}
                    color={visual.color}
                    size={48}
                  />

                  <View style={{ flex: 1 }}>
                    <View style={styles.titleRow}>
                      <Text
                        style={[styles.title, { color: ui.text }]}
                        numberOfLines={1}
                      >
                        {item.title || visual.label}
                      </Text>

                      {!item.isRead && <View style={styles.unreadDot} />}
                    </View>

                    <Text
                      style={[styles.message, { color: ui.muted }]}
                      numberOfLines={2}
                    >
                      {item.message}
                    </Text>

                    <View style={styles.metaRow}>
                      <View
                        style={[
                          styles.typePill,
                          { backgroundColor: `${visual.color}18` },
                        ]}
                      >
                        <Text
                          style={[styles.typeText, { color: visual.color }]}
                        >
                          {visual.label}
                        </Text>
                      </View>

                      <Text style={[styles.time, { color: ui.subtle }]}>
                        {formatTime(item.createdAt)}
                      </Text>
                    </View>
                  </View>

                  <Ionicons name="chevron-forward" size={17} color={ui.muted} />
                </Pressable>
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
  readAllBtn: {
    height: 36,
    borderRadius: 18,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 76,
  },
  readAllText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 12,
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
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  title: {
    flex: 1,
    fontFamily: "Faustina_700Bold",
    fontSize: 15,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: "#EF4444",
  },
  message: {
    marginTop: 4,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
    lineHeight: 17,
  },
  metaRow: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  typePill: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  typeText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 10.5,
  },
  time: {
    fontFamily: "Faustina_400Regular",
    fontSize: 11.5,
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
