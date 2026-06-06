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
  getGroupContributions,
  GroupContribution,
} from "../../services/groupFinance";
import {
  commonStyles,
  getErrMsg,
  getGroupUi,
  getShadow,
  GREEN,
  normalizeColor,
  normalizeIcon,
} from "./groupUi";
import IconBubble from "../../components/fintech/IconBubble";
import FinAvatar from "../../components/fintech/FinAvatar";

type Rt = RouteProp<GroupStackParamList, "ContributionHistory">;

function formatMoney(value?: number | null) {
  return Number(value || 0).toLocaleString("vi-VN") + " đ";
}

function formatDateTime(value?: string) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return `${String(d.getDate()).padStart(2, "0")}/${String(
    d.getMonth() + 1,
  ).padStart(2, "0")}/${d.getFullYear()} ${String(d.getHours()).padStart(
    2,
    "0",
  )}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function getContributorName(item: GroupContribution) {
  return (
    item.userNickname || item.userName || item.userFullName || "Thành viên"
  );
}

export default function ContributionHistoryScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<Rt>();
  const insets = useSafeAreaInsets();

  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getGroupUi(isDark), [isDark]);
  const shadow = getShadow(isDark);

  const { groupId, planId } = route.params;

  const [items, setItems] = useState<GroupContribution[]>([]);
  const [loading, setLoading] = useState(true);

  const total = items
    .filter((item) => item.status !== "reversed")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const reversedTotal = items
    .filter((item) => item.status === "reversed")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const load = useCallback(async () => {
    try {
      setLoading(true);

      const data = await getGroupContributions(groupId, {
        planId,
      });

      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      Toast.show({ type: "error", text1: getErrMsg(e) });
    } finally {
      setLoading(false);
    }
  }, [groupId, planId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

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
              Lịch sử đóng góp
            </Text>
            <Text style={[commonStyles.h2, { color: ui.muted }]}>
              Các khoản đóng góp đã được ghi nhận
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
          <Text style={[styles.heroLabel, { color: ui.muted }]}>
            Tổng đóng góp hợp lệ
          </Text>
          <Text style={[styles.heroValue, { color: ui.text }]}>
            {formatMoney(total)}
          </Text>

          <View style={styles.heroMeta}>
            <View
              style={[
                styles.metaPill,
                { backgroundColor: "rgba(78,236,165,0.16)" },
              ]}
            >
              <Ionicons
                name="checkmark-circle-outline"
                size={14}
                color={GREEN}
              />
              <Text style={[styles.metaPillText, { color: ui.text }]}>
                {items.filter((x) => x.status !== "reversed").length} khoản hợp
                lệ
              </Text>
            </View>

            {reversedTotal > 0 && (
              <View
                style={[
                  styles.metaPill,
                  { backgroundColor: "rgba(239,68,68,0.12)" },
                ]}
              >
                <Ionicons
                  name="return-down-back-outline"
                  size={14}
                  color={ui.danger}
                />
                <Text style={[styles.metaPillText, { color: ui.text }]}>
                  Hoàn tác {formatMoney(reversedTotal)}
                </Text>
              </View>
            )}
          </View>
        </View>

        <Text style={[commonStyles.sectionTitle, { color: ui.text }]}>
          Danh sách ghi nhận
        </Text>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={GREEN} />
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
                <Ionicons name="receipt-outline" size={60} color={GREEN} />
                <Text style={[styles.emptyTitle, { color: ui.text }]}>
                  Chưa có lịch sử đóng góp
                </Text>
                <Text style={[styles.emptyDesc, { color: ui.muted }]}>
                  Khi owner ghi nhận đóng góp, lịch sử sẽ hiển thị tại đây.
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const contributor = getContributorName(item);
              const walletColor = normalizeColor(item.walletColor, GREEN);
              const walletIcon = normalizeIcon(item.walletIcon, "cash-outline");
              const isReversed = item.status === "reversed";

              return (
                <View
                  style={[
                    styles.card,
                    { backgroundColor: ui.card, borderColor: ui.border },
                    shadow,
                  ]}
                >
                  <IconBubble
                    icon={walletIcon}
                    color={isReversed ? ui.danger : walletColor}
                    size={48}
                  />

                  <View style={{ flex: 1 }}>
                    <View style={styles.cardTop}>
                      <Text
                        style={[styles.title, { color: ui.text }]}
                        numberOfLines={1}
                      >
                        {contributor}
                      </Text>

                      <Text
                        style={[
                          styles.amount,
                          { color: isReversed ? ui.danger : GREEN },
                        ]}
                      >
                        {isReversed ? "-" : "+"}
                        {formatMoney(item.amount)}
                      </Text>
                    </View>

                    <View style={styles.avatarRow}>
                      <FinAvatar
                        uri={item.userAvatarUrl}
                        name={contributor}
                        size={24}
                        bg={ui.input}
                        textColor={GREEN}
                        borderColor={ui.border}
                      />

                      <Text
                        style={[styles.desc, { color: ui.muted }]}
                        numberOfLines={1}
                      >
                        {item.note || "Đóng góp vào quỹ"}
                      </Text>
                    </View>

                    <View style={styles.bottomRow}>
                      <Text style={[styles.time, { color: ui.muted }]}>
                        {formatDateTime(item.contributedAt || item.createdAt)}
                      </Text>

                      <View
                        style={[
                          styles.statusPill,
                          {
                            backgroundColor: isReversed
                              ? "rgba(239,68,68,0.14)"
                              : "rgba(78,236,165,0.16)",
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusText,
                            { color: isReversed ? ui.danger : GREEN },
                          ]}
                        >
                          {isReversed ? "reversed" : "completed"}
                        </Text>
                      </View>
                    </View>

                    {item.recordedByName && (
                      <Text
                        style={[styles.recordedBy, { color: ui.subtle }]}
                        numberOfLines={1}
                      >
                        Ghi nhận bởi {item.recordedByName}
                      </Text>
                    )}
                  </View>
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
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
  },
  heroLabel: {
    fontFamily: "Faustina_500Medium",
    fontSize: 12.5,
  },
  heroValue: {
    marginTop: 4,
    fontFamily: "Faustina_700Bold",
    fontSize: 28,
    letterSpacing: -0.5,
  },
  heroMeta: {
    marginTop: 14,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  metaPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  metaPillText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 11.5,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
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
    gap: 10,
  },
  title: {
    flex: 1,
    fontFamily: "Faustina_700Bold",
    fontSize: 15,
  },
  amount: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13.5,
  },
  avatarRow: {
    marginTop: 7,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  desc: {
    flex: 1,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
  },
  bottomRow: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  time: {
    flex: 1,
    fontFamily: "Faustina_400Regular",
    fontSize: 11.5,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 10,
    textTransform: "capitalize",
  },
  recordedBy: {
    marginTop: 5,
    fontFamily: "Faustina_400Regular",
    fontSize: 11,
  },
  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  emptyTitle: {
    marginTop: 14,
    fontFamily: "Faustina_700Bold",
    fontSize: 20,
  },
  emptyDesc: {
    marginTop: 8,
    textAlign: "center",
    fontFamily: "Faustina_400Regular",
    lineHeight: 19,
  },
});
