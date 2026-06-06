import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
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

import { useTheme } from "../../theme/ThemeContext";
import type { GroupStackParamList } from "../../app/GroupStack";
import { FamilyGroup, getGroupDetail } from "../../services/groups";
import {
  commonStyles,
  getErrMsg,
  getGroupUi,
  getShadow,
  GREEN,
} from "./groupUi";
import FinAvatar from "../../components/fintech/FinAvatar";

type Rt = RouteProp<GroupStackParamList, "GroupDetail">;

type FeatureProps = {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  title: string;
  desc: string;
  color?: string;
  ui: any;
  shadow: any;
  onPress: () => void;
};

function getGroupName(group?: any) {
  return group?.name || group?.groupName || "Nhóm tài chính";
}

function getRole(group?: any) {
  return group?.myRole || group?.role || "member";
}

function getMemberCount(group?: any) {
  return Number(group?.memberCount || group?.membersCount || 1);
}

function Feature({
  icon,
  title,
  desc,
  color = GREEN,
  ui,
  shadow,
  onPress,
}: FeatureProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.featureCard,
        {
          backgroundColor: ui.card,
          borderColor: ui.border,
          opacity: pressed ? 0.92 : 1,
        },
        shadow,
      ]}
    >
      <View
        style={[
          styles.featureIcon,
          {
            backgroundColor: `${color}22`,
            borderColor: `${color}44`,
          },
        ]}
      >
        <Ionicons name={icon} size={22} color={color} />
      </View>

      <View style={{ flex: 1 }}>
        <Text
          style={[styles.featureTitle, { color: ui.text }]}
          numberOfLines={1}
        >
          {title}
        </Text>
        <Text
          style={[styles.featureDesc, { color: ui.muted }]}
          numberOfLines={2}
        >
          {desc}
        </Text>
      </View>

      <Ionicons name="chevron-forward" size={18} color={ui.muted} />
    </Pressable>
  );
}

export default function GroupDetailScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<Rt>();
  const insets = useSafeAreaInsets();

  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getGroupUi(isDark), [isDark]);
  const shadow = getShadow(isDark);

  const { groupId } = route.params;

  const [group, setGroup] = useState<FamilyGroup | any>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getGroupDetail(groupId);
      setGroup(data);
    } catch (e) {
      Toast.show({ type: "error", text1: getErrMsg(e) });
      nav.goBack();
    } finally {
      setLoading(false);
    }
  }, [groupId, nav]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: ui.bg }]}>
        <ActivityIndicator color={GREEN} />
        <Text style={[styles.loadingText, { color: ui.muted }]}>
          Đang tải nhóm...
        </Text>
      </View>
    );
  }

  if (!group) {
    return (
      <View style={[styles.center, { backgroundColor: ui.bg }]}>
        <Text style={{ color: ui.text }}>Không tìm thấy nhóm</Text>
      </View>
    );
  }

  const groupName = getGroupName(group);
  const role = getRole(group);
  const isOwner = role === "owner";
  const memberCount = getMemberCount(group);

  return (
    <View style={[commonStyles.root, { backgroundColor: ui.bg }]}>
      <View style={{ height: insets.top, backgroundColor: ui.bg }} />

      <ScrollView
        style={commonStyles.page}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: 10,
          paddingBottom: insets.bottom + 92,
        }}
      >
        <View style={styles.topBar}>
          <Pressable onPress={() => nav.goBack()} style={commonStyles.backBtn}>
            <Ionicons name="chevron-back" size={24} color={ui.text} />
          </Pressable>

          <View style={{ flexDirection: "row", gap: 8 }}>
            {isOwner && (
              <Pressable
                onPress={() => nav.navigate("EditGroup", { groupId })}
                style={[
                  styles.topBtn,
                  { backgroundColor: ui.card, borderColor: ui.border },
                  shadow,
                ]}
              >
                <Ionicons name="create-outline" size={17} color={GREEN} />
                <Text style={[styles.topBtnText, { color: ui.text }]}>Sửa</Text>
              </Pressable>
            )}

            <Pressable
              onPress={() =>
                nav.navigate("GroupMembers", {
                  groupId,
                  groupName,
                  myRole: role,
                })
              }
              style={[
                styles.topBtn,
                { backgroundColor: ui.card, borderColor: ui.border },
                shadow,
              ]}
            >
              <Ionicons name="people-outline" size={17} color={GREEN} />
              <Text style={[styles.topBtnText, { color: ui.text }]}>
                {memberCount}
              </Text>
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
          <View style={styles.heroTop}>
            <FinAvatar
              uri={group.avatarUrl || group.groupAvatarUrl}
              name={groupName}
              size={62}
              bg="rgba(78,236,165,0.16)"
              textColor={GREEN}
              borderColor={isOwner ? GREEN : ui.border}
            />

            <View style={{ flex: 1 }}>
              <View style={styles.titleRow}>
                <Text
                  style={[styles.groupTitle, { color: ui.text }]}
                  numberOfLines={1}
                >
                  {groupName}
                </Text>

                <View
                  style={[
                    styles.rolePill,
                    {
                      backgroundColor: isOwner
                        ? "rgba(78,236,165,0.18)"
                        : ui.input,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.roleText,
                      { color: isOwner ? GREEN : ui.muted },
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
                {group.description ||
                  "Không gian quản lý tài chính chung của nhóm."}
              </Text>
            </View>
          </View>

          <View style={styles.heroDivider} />

          <View style={styles.quickStats}>
            <View style={styles.quickItem}>
              <Text style={[styles.quickValue, { color: ui.text }]}>
                {memberCount}
              </Text>
              <Text style={[styles.quickLabel, { color: ui.muted }]}>
                Thành viên
              </Text>
            </View>

            <View style={styles.quickItem}>
              <Text style={[styles.quickValue, { color: ui.text }]}>7</Text>
              <Text style={[styles.quickLabel, { color: ui.muted }]}>
                Module
              </Text>
            </View>

            <View style={styles.quickItem}>
              <Text style={[styles.quickValue, { color: GREEN }]}>Live</Text>
              <Text style={[styles.quickLabel, { color: ui.muted }]}>Chat</Text>
            </View>
          </View>
        </View>

        <Text style={[commonStyles.sectionTitle, { color: ui.text }]}>
          Không gian nhóm
        </Text>

        <View style={styles.grid}>
          <Feature
            icon="chatbubbles-outline"
            title="Chat nhóm"
            desc="Trò chuyện realtime với thành viên"
            color="#38BDF8"
            ui={ui}
            shadow={shadow}
            onPress={() =>
              nav.navigate("GroupChat", {
                groupId,
                groupName,
              })
            }
          />

          <Feature
            icon="wallet-outline"
            title="Ví nhóm"
            desc="Quản lý các ví chung của nhóm"
            color={GREEN}
            ui={ui}
            shadow={shadow}
            onPress={() =>
              nav.navigate("GroupWallets", {
                groupId,
                groupName,
                myRole: role,
              })
            }
          />

          <Feature
            icon="folder-outline"
            title="Danh mục nhóm"
            desc="Tạo danh mục thu chi dùng riêng cho nhóm"
            color="#F97316"
            ui={ui}
            shadow={shadow}
            onPress={() =>
              nav.navigate("GroupCategories", {
                groupId,
                groupName,
                myRole: role,
              })
            }
          />

          <Feature
            icon="swap-horizontal-outline"
            title="Giao dịch nhóm"
            desc="Ghi nhận thu chi chung theo nhóm"
            color="#A78BFA"
            ui={ui}
            shadow={shadow}
            onPress={() =>
              nav.navigate("GroupTransactions", {
                groupId,
                groupName,
              })
            }
          />

          <Feature
            icon="pie-chart-outline"
            title="Ngân sách nhóm"
            desc="Theo dõi hạn mức chi tiêu theo tháng"
            color="#F59E0B"
            ui={ui}
            shadow={shadow}
            onPress={() =>
              nav.navigate("GroupBudgets", {
                groupId,
                groupName,
                myRole: role,
              })
            }
          />

          <Feature
            icon="cash-outline"
            title="Quỹ đóng góp"
            desc="Phân bổ, ghi nhận và theo dõi đóng góp"
            color="#22C55E"
            ui={ui}
            shadow={shadow}
            onPress={() =>
              nav.navigate("GroupContributionPlans", {
                groupId,
                groupName,
                myRole: role,
              })
            }
          />

          <Feature
            icon="alarm-outline"
            title="Nhắc nhở nhóm"
            desc="Tạo lịch nhắc và gửi thông báo cho thành viên"
            color="#F43F5E"
            ui={ui}
            shadow={shadow}
            onPress={() =>
              nav.navigate("GroupReminders", {
                groupId,
                groupName,
                myRole: role,
              })
            }
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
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
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  topBtn: {
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  topBtnText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 12,
  },
  heroCard: {
    marginTop: 14,
    borderRadius: 28,
    borderWidth: 1,
    padding: 16,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  groupTitle: {
    flex: 1,
    fontFamily: "Faustina_700Bold",
    fontSize: 22,
    letterSpacing: -0.4,
  },
  groupDesc: {
    marginTop: 5,
    fontFamily: "Faustina_400Regular",
    fontSize: 13,
    lineHeight: 18,
  },
  rolePill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  roleText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 10.5,
    textTransform: "capitalize",
  },
  heroDivider: {
    marginVertical: 16,
    height: 1,
    backgroundColor: "rgba(148,163,184,0.18)",
  },
  quickStats: {
    flexDirection: "row",
    gap: 10,
  },
  quickItem: {
    flex: 1,
    alignItems: "center",
  },
  quickValue: {
    fontFamily: "Faustina_700Bold",
    fontSize: 18,
  },
  quickLabel: {
    marginTop: 3,
    fontFamily: "Faustina_400Regular",
    fontSize: 11.5,
  },
  grid: {
    gap: 10,
  },
  featureCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  featureTitle: {
    fontFamily: "Faustina_700Bold",
    fontSize: 15.5,
  },
  featureDesc: {
    marginTop: 3,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
    lineHeight: 17,
  },
});
