import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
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
  acceptGroupInvitation,
  declineGroupInvitation,
  getMyGroupInvitations,
  GroupInvitation,
} from "../../services/groups";
import {
  commonStyles,
  getErrMsg,
  getGroupUi,
  getShadow,
  GREEN,
} from "./groupUi";
import FinAvatar from "../../components/fintech/FinAvatar";
import IconBubble from "../../components/fintech/IconBubble";

function formatDate(value?: string) {
  if (!value) return "Không rõ hạn";

  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);

  return `${String(d.getDate()).padStart(2, "0")}/${String(
    d.getMonth() + 1,
  ).padStart(2, "0")}/${d.getFullYear()}`;
}

function getStatusColor(status: GroupInvitation["status"], ui: any) {
  if (status === "pending") return GREEN;
  if (status === "accepted") return "#38BDF8";
  if (status === "declined") return ui.danger;
  if (status === "cancelled") return ui.subtle;
  if (status === "expired") return ui.warning;
  return ui.muted;
}

export default function GroupInvitationsScreen() {
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();

  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getGroupUi(isDark), [isDark]);
  const shadow = getShadow(isDark);

  const [items, setItems] = useState<GroupInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actingId, setActingId] = useState<number | null>(null);

  const pendingCount = items.filter((item) => item.status === "pending").length;

  const load = useCallback(async () => {
    try {
      const data = await getMyGroupInvitations();
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      Toast.show({ type: "error", text1: getErrMsg(e) });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onAccept = async (id: number) => {
    try {
      setActingId(id);
      await acceptGroupInvitation(id);
      Toast.show({ type: "success", text1: "Bạn đã tham gia nhóm" });
      load();
    } catch (e) {
      Toast.show({ type: "error", text1: getErrMsg(e) });
    } finally {
      setActingId(null);
    }
  };

  const onDecline = async (id: number) => {
    try {
      setActingId(id);
      await declineGroupInvitation(id);
      Toast.show({ type: "success", text1: "Đã từ chối lời mời" });
      load();
    } catch (e) {
      Toast.show({ type: "error", text1: getErrMsg(e) });
    } finally {
      setActingId(null);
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
            <Text style={[commonStyles.h1, { color: ui.text }]}>
              Lời mời nhóm
            </Text>
            <Text style={[commonStyles.h2, { color: ui.muted }]}>
              Xác nhận các nhóm đang mời bạn tham gia.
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
            <Ionicons name="mail-unread-outline" size={24} color="#063B2B" />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={[styles.heroLabel, { color: ui.muted }]}>
              Lời mời đang chờ
            </Text>
            <Text style={[styles.heroValue, { color: ui.text }]}>
              {pendingCount} lời mời pending
            </Text>
          </View>
        </View>

        <Text style={[commonStyles.sectionTitle, { color: ui.text }]}>
          Danh sách lời mời
        </Text>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={GREEN} />
            <Text style={[styles.loadingText, { color: ui.muted }]}>
              Đang tải lời mời...
            </Text>
          </View>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(item) => String(item.id)}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  load();
                }}
                tintColor={GREEN}
              />
            }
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
                  <Ionicons name="mail-open-outline" size={56} color={GREEN} />
                </View>

                <Text style={[styles.emptyTitle, { color: ui.text }]}>
                  Không có lời mời nào
                </Text>

                <Text style={[styles.emptyDesc, { color: ui.muted }]}>
                  Khi có người mời bạn vào nhóm, lời mời sẽ hiển thị tại đây.
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const color = getStatusColor(item.status, ui);
              const isPending = item.status === "pending";
              const isActing = actingId === item.id;

              return (
                <View
                  style={[
                    styles.card,
                    {
                      backgroundColor: ui.card,
                      borderColor: isPending ? `${GREEN}55` : ui.border,
                    },
                    shadow,
                  ]}
                >
                  <View style={styles.cardTop}>
                    <FinAvatar
                      name={item.groupName || "Nhóm"}
                      size={50}
                      bg="rgba(78,236,165,0.16)"
                      textColor={GREEN}
                      borderColor={isPending ? GREEN : ui.border}
                    />

                    <View style={{ flex: 1 }}>
                      <View style={styles.titleRow}>
                        <Text
                          style={[styles.title, { color: ui.text }]}
                          numberOfLines={1}
                        >
                          {item.groupName || "Nhóm tài chính"}
                        </Text>

                        <View
                          style={[
                            styles.statusPill,
                            { backgroundColor: `${color}22` },
                          ]}
                        >
                          <Text style={[styles.statusText, { color }]}>
                            {item.status}
                          </Text>
                        </View>
                      </View>

                      <Text
                        style={[styles.desc, { color: ui.muted }]}
                        numberOfLines={2}
                      >
                        Bạn được mời tham gia nhóm qua email {item.invitedEmail}
                        .
                      </Text>
                    </View>
                  </View>

                  <View style={styles.metaRow}>
                    <View
                      style={[styles.metaChip, { backgroundColor: ui.input }]}
                    >
                      <Ionicons name="person-outline" size={12} color={GREEN} />
                      <Text
                        style={[styles.metaText, { color: ui.text }]}
                        numberOfLines={1}
                      >
                        {item.invitedByName || "Người mời"}
                      </Text>
                    </View>

                    <View
                      style={[styles.metaChip, { backgroundColor: ui.input }]}
                    >
                      <Ionicons name="time-outline" size={12} color={GREEN} />
                      <Text style={[styles.metaText, { color: ui.text }]}>
                        Hạn {formatDate(item.expiresAt)}
                      </Text>
                    </View>
                  </View>

                  {isPending ? (
                    <View style={styles.actionRow}>
                      <Pressable
                        disabled={isActing}
                        onPress={() => onDecline(item.id)}
                        style={[
                          styles.secondaryAction,
                          { backgroundColor: "rgba(239,68,68,0.12)" },
                        ]}
                      >
                        <Ionicons
                          name="close-outline"
                          size={17}
                          color={ui.danger}
                        />
                        <Text
                          style={[
                            styles.secondaryActionText,
                            { color: ui.danger },
                          ]}
                        >
                          Từ chối
                        </Text>
                      </Pressable>

                      <Pressable
                        disabled={isActing}
                        onPress={() => onAccept(item.id)}
                        style={[
                          styles.primaryAction,
                          { backgroundColor: GREEN },
                        ]}
                      >
                        {isActing ? (
                          <ActivityIndicator size="small" color="#063B2B" />
                        ) : (
                          <>
                            <Ionicons
                              name="checkmark-outline"
                              size={17}
                              color="#063B2B"
                            />
                            <Text style={styles.primaryActionText}>
                              Tham gia
                            </Text>
                          </>
                        )}
                      </Pressable>
                    </View>
                  ) : (
                    <View style={styles.closedRow}>
                      <IconBubble
                        icon={
                          item.status === "accepted"
                            ? "checkmark-circle-outline"
                            : "information-circle-outline"
                        }
                        color={color}
                        size={34}
                      />
                      <Text style={[styles.closedText, { color: ui.muted }]}>
                        Lời mời này đã được xử lý.
                      </Text>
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
    borderRadius: 24,
    borderWidth: 1,
    padding: 14,
    marginBottom: 11,
  },
  cardTop: {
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
    fontSize: 16,
  },
  desc: {
    marginTop: 4,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
    lineHeight: 17,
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
  metaRow: {
    marginTop: 13,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  metaChip: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 5,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  metaText: {
    maxWidth: 180,
    fontFamily: "Faustina_700Bold",
    fontSize: 11,
  },
  actionRow: {
    marginTop: 14,
    flexDirection: "row",
    gap: 10,
  },
  secondaryAction: {
    flex: 1,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
  },
  secondaryActionText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 12.5,
  },
  primaryAction: {
    flex: 1.25,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
  },
  primaryActionText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 12.5,
    color: "#063B2B",
  },
  closedRow: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  closedText: {
    flex: 1,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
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
