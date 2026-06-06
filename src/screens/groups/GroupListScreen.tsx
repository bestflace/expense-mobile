import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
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
import { FamilyGroup, GroupRole, getMyGroups } from "../../services/groups";
import { getUnreadNotificationCount } from "../../services/notifications";
import {
  commonStyles,
  getErrMsg,
  getGroupUi,
  getShadow,
  GREEN,
} from "./groupUi";
import FinAvatar from "../../components/fintech/FinAvatar";

function getGroupName(group: FamilyGroup) {
  return group.name || "Nhóm tài chính";
}

function getGroupDescription(group: FamilyGroup) {
  return group.description || "Quản lý chi tiêu, ngân sách và đóng góp chung";
}

function getMemberCount(group: FamilyGroup) {
  return Number(group.memberCount || 1);
}

function getRole(group: FamilyGroup): GroupRole {
  return group.myRole || "member";
}

export default function GroupListScreen() {
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();

  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getGroupUi(isDark), [isDark]);
  const shadow = getShadow(isDark);

  const [groups, setGroups] = useState<FamilyGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const load = useCallback(async () => {
    try {
      const [groupsData, unreadData] = await Promise.all([
        getMyGroups(),
        getUnreadNotificationCount().catch(() => ({ total: 0 })),
      ]);

      setGroups(Array.isArray(groupsData) ? groupsData : []);
      setUnreadCount(Number(unreadData?.total || 0));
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

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  const onCreate = () => {
    nav.navigate("CreateGroup");
  };

  const ownerCount = groups.filter((g: any) => getRole(g) === "owner").length;
  const memberCount = groups.length - ownerCount;

  return (
    <View style={[commonStyles.root, { backgroundColor: ui.bg }]}>
      <View style={{ height: insets.top, backgroundColor: ui.bg }} />

      <View style={commonStyles.page}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.eyebrow, { color: GREEN }]}>
              GROUP FINANCE
            </Text>
            <Text style={[styles.title, { color: ui.text }]}>Nhóm của bạn</Text>
            <Text style={[styles.subtitle, { color: ui.muted }]}>
              Quản lý tài chính chung cùng gia đình, bạn bè hoặc nhóm dự án.
            </Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => nav.navigate("Notifications")}
              style={[
                styles.bellBtn,
                { backgroundColor: ui.card, borderColor: ui.border },
                shadow,
              ]}
            >
              <Ionicons name="notifications-outline" size={20} color={GREEN} />

              {unreadCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </Text>
                </View>
              )}
            </Pressable>

            <Pressable
              onPress={onCreate}
              android_ripple={{ color: "rgba(6,59,43,0.12)" }}
              style={({ pressed }) => [
                styles.addBtn,
                {
                  opacity: pressed && Platform.OS !== "android" ? 0.9 : 1,
                },
              ]}
            >
              <Ionicons name="add" size={18} color="#063B2B" />
              <Text style={styles.addBtnText}>Tạo</Text>
            </Pressable>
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
            <Ionicons name="people-outline" size={24} color="#063B2B" />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={[styles.heroLabel, { color: ui.muted }]}>
              Tổng quan nhóm
            </Text>
            <Text style={[styles.heroValue, { color: ui.text }]}>
              {groups.length} nhóm đang tham gia
            </Text>

            <View style={styles.heroStats}>
              <View
                style={[
                  styles.statChip,
                  { backgroundColor: "rgba(78,236,165,0.16)" },
                ]}
              >
                <Text style={[styles.statText, { color: ui.text }]}>
                  Owner {ownerCount}
                </Text>
              </View>

              <View style={[styles.statChip, { backgroundColor: ui.input }]}>
                <Text style={[styles.statText, { color: ui.text }]}>
                  Member {memberCount}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <Text style={[commonStyles.sectionTitle, { color: ui.text }]}>
          Danh sách nhóm
        </Text>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={GREEN} />
            <Text style={[styles.loadingText, { color: ui.muted }]}>
              Đang tải nhóm...
            </Text>
          </View>
        ) : (
          <FlatList
            data={groups}
            keyExtractor={(item: any) => String(item.id || item.groupId)}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={GREEN}
              />
            }
            contentContainerStyle={{
              paddingBottom: insets.bottom + 92,
              flexGrow: groups.length === 0 ? 1 : undefined,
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
                    name="people-circle-outline"
                    size={58}
                    color={GREEN}
                  />
                </View>

                <Text style={[styles.emptyTitle, { color: ui.text }]}>
                  Chưa có nhóm nào
                </Text>

                <Text style={[styles.emptyDesc, { color: ui.muted }]}>
                  Tạo nhóm đầu tiên để quản lý ví chung, ngân sách, quỹ đóng góp
                  và chat nhóm.
                </Text>

                <Pressable
                  onPress={onCreate}
                  style={[
                    commonStyles.primaryBtn,
                    {
                      marginTop: 18,
                      paddingHorizontal: 22,
                      backgroundColor: GREEN,
                    },
                  ]}
                >
                  <Ionicons name="add" size={18} color="#063B2B" />
                  <Text style={commonStyles.primaryBtnText}>Tạo nhóm mới</Text>
                </Pressable>
              </View>
            }
            renderItem={({ item }: { item: any }) => {
              const groupId = Number(item.id || item.groupId);
              const name = getGroupName(item);
              const desc = getGroupDescription(item);
              const role = getRole(item);
              const count = getMemberCount(item);

              return (
                <Pressable
                  onPress={() => nav.navigate("GroupDetail", { groupId })}
                  style={({ pressed }) => [
                    styles.groupCard,
                    {
                      backgroundColor: ui.card,
                      borderColor:
                        role === "owner" ? "rgba(78,236,165,0.42)" : ui.border,
                      opacity: pressed ? 0.92 : 1,
                    },
                    shadow,
                  ]}
                >
                  <View style={styles.cardTop}>
                    <FinAvatar
                      uri={item.avatarUrl || item.groupAvatarUrl}
                      name={name}
                      size={52}
                      bg="rgba(78,236,165,0.16)"
                      textColor={GREEN}
                      borderColor={role === "owner" ? GREEN : ui.border}
                    />

                    <View style={{ flex: 1 }}>
                      <View style={styles.nameRow}>
                        <Text
                          style={[styles.groupName, { color: ui.text }]}
                          numberOfLines={1}
                        >
                          {name}
                        </Text>

                        <View
                          style={[
                            styles.rolePill,
                            {
                              backgroundColor:
                                role === "owner"
                                  ? "rgba(78,236,165,0.18)"
                                  : ui.input,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.roleText,
                              { color: role === "owner" ? GREEN : ui.muted },
                            ]}
                          >
                            {role}
                          </Text>
                        </View>
                      </View>

                      <Text
                        style={[styles.groupDesc, { color: ui.muted }]}
                        numberOfLines={2}
                      >
                        {desc}
                      </Text>
                    </View>

                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color={ui.muted}
                    />
                  </View>

                  <View style={styles.cardBottom}>
                    <View
                      style={[styles.infoChip, { backgroundColor: ui.input }]}
                    >
                      <Ionicons name="people-outline" size={13} color={GREEN} />
                      <Text style={[styles.infoText, { color: ui.text }]}>
                        {count} thành viên
                      </Text>
                    </View>

                    <View
                      style={[styles.infoChip, { backgroundColor: ui.input }]}
                    >
                      <Ionicons name="wallet-outline" size={13} color={GREEN} />
                      <Text style={[styles.infoText, { color: ui.text }]}>
                        Group finance
                      </Text>
                    </View>
                  </View>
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
    marginTop: 12,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  eyebrow: {
    fontFamily: "Faustina_700Bold",
    fontSize: 11,
    letterSpacing: 1.4,
  },
  title: {
    marginTop: 3,
    fontFamily: "Faustina_700Bold",
    fontSize: 27,
    letterSpacing: -0.5,
  },
  subtitle: {
    marginTop: 5,
    fontFamily: "Faustina_400Regular",
    fontSize: 13,
    lineHeight: 18,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 4,
  },
  bellBtn: {
    width: 39,
    height: 39,
    borderRadius: 19.5,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  badge: {
    position: "absolute",
    top: -5,
    right: -5,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#EF4444",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
  },
  badgeText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 10,
    color: "#FFFFFF",
    lineHeight: 12,
  },
  addBtn: {
    height: 39,
    borderRadius: 19.5,
    paddingHorizontal: 12,
    backgroundColor: GREEN,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 5,
  },
  addBtnText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 12.5,
    color: "#063B2B",
  },
  heroCard: {
    marginTop: 18,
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
    fontSize: 19,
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
  groupCard: {
    marginBottom: 11,
    borderRadius: 24,
    borderWidth: 1,
    padding: 14,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  groupName: {
    flex: 1,
    fontFamily: "Faustina_700Bold",
    fontSize: 16,
  },
  groupDesc: {
    marginTop: 4,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
    lineHeight: 17,
  },
  rolePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  roleText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 10.5,
    textTransform: "capitalize",
  },
  cardBottom: {
    marginTop: 13,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  infoChip: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  infoText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 11,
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
