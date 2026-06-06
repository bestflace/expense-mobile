import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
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

import { useTheme } from "../../theme/ThemeContext";
import type { GroupStackParamList } from "../../app/GroupStack";
import {
  commonStyles,
  getErrMsg,
  getGroupUi,
  getShadow,
  GREEN,
  normalizeColor,
  normalizeIcon,
} from "./groupUi";
import {
  getContributionPlanDetail,
  GroupContributionAssignment,
  GroupContributionPlanDetail,
  recordContribution,
  updateContributionPlan,
  upsertContributionAssignments,
} from "../../services/groupFinance";
import { getGroupMembers, GroupMember } from "../../services/groups";
import IconBubble from "../../components/fintech/IconBubble";
import FinAvatar from "../../components/fintech/FinAvatar";

type Rt = RouteProp<GroupStackParamList, "ContributionPlanDetail">;

function formatMoney(value?: number | null) {
  return Number(value || 0).toLocaleString("vi-VN") + " đ";
}

function formatDate(value?: string | null) {
  if (!value) return "Chưa đặt hạn";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return `${String(d.getDate()).padStart(2, "0")}/${String(
    d.getMonth() + 1,
  ).padStart(2, "0")}/${d.getFullYear()}`;
}

function getMemberName(item: GroupContributionAssignment) {
  return (
    item.nickname ||
    item.userName ||
    item.fullName ||
    item.email ||
    "Thành viên"
  );
}

export default function ContributionPlanDetailScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<Rt>();
  const insets = useSafeAreaInsets();

  const { mode } = useTheme();
  const isDark = mode === "dark";
  const ui = useMemo(() => getGroupUi(isDark), [isDark]);
  const shadow = getShadow(isDark);

  const { groupId, planId, myRole } = route.params;
  const isOwner = myRole === "owner";

  const [detail, setDetail] = useState<GroupContributionPlanDetail | null>(
    null,
  );
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [loading, setLoading] = useState(true);

  const [assignOpen, setAssignOpen] = useState(false);
  const [contributeOpen, setContributeOpen] = useState(false);
  const [selectedAssignment, setSelectedAssignment] =
    useState<GroupContributionAssignment | null>(null);

  const [defaultAmount, setDefaultAmount] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);

      const [d, m] = await Promise.all([
        getContributionPlanDetail(groupId, planId),
        getGroupMembers(groupId),
      ]);

      setDetail(d);
      setMembers(Array.isArray(m) ? m : []);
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

  const assignments = detail?.assignments || [];

  const totalExpected = assignments.reduce(
    (sum, item) => sum + Number(item.expectedAmount || 0),
    0,
  );

  const totalPaid = assignments.reduce(
    (sum, item) => sum + Number(item.paidAmount || 0),
    0,
  );

  const remaining = Math.max(totalExpected - totalPaid, 0);

  const percent =
    totalExpected > 0 ? Math.min((totalPaid / totalExpected) * 100, 100) : 0;

  const paidCount = assignments.filter((x) => x.status === "paid").length;
  const partialCount = assignments.filter((x) => x.status === "partial").length;
  const unpaidCount = assignments.filter((x) => x.status === "unpaid").length;

  const walletColor = normalizeColor(detail?.walletColor, GREEN);
  const walletIcon = normalizeIcon(detail?.walletIcon, "cash-outline");

  const onAutoAssign = async () => {
    const amount = Number(defaultAmount);

    if (!amount || amount <= 0) {
      return Alert.alert(
        "Sai số tiền",
        "Vui lòng nhập số tiền mỗi người cần đóng",
      );
    }

    if (members.length === 0) {
      return Alert.alert(
        "Chưa có thành viên",
        "Nhóm chưa có thành viên để phân bổ",
      );
    }

    try {
      setSaving(true);

      await upsertContributionAssignments(
        groupId,
        planId,
        members.map((member) => ({
          userId: member.userId,
          expectedAmount: amount,
        })),
      );

      Toast.show({ type: "success", text1: "Đã phân bổ đóng góp" });
      setAssignOpen(false);
      setDefaultAmount("");
      load();
    } catch (e) {
      Toast.show({ type: "error", text1: getErrMsg(e) });
    } finally {
      setSaving(false);
    }
  };

  const openRecord = (assignment: GroupContributionAssignment) => {
    setSelectedAssignment(assignment);

    const remain = Math.max(
      Number(assignment.expectedAmount || 0) -
        Number(assignment.paidAmount || 0),
      0,
    );

    setPayAmount(String(remain || ""));
    setNote("");
    setContributeOpen(true);
  };

  const onRecordContribution = async () => {
    if (!detail || !selectedAssignment) return;

    const amount = Number(payAmount);

    if (!amount || amount <= 0) {
      return Alert.alert("Sai số tiền", "Số tiền đóng góp phải lớn hơn 0");
    }

    try {
      setSaving(true);

      await recordContribution(groupId, {
        groupWalletId: detail.groupWalletId,
        contributionPlanId: detail.id,
        assignmentId: selectedAssignment.id,
        userId: selectedAssignment.userId,
        amount,
        note: note.trim() || undefined,
      });

      Toast.show({ type: "success", text1: "Đã ghi nhận đóng góp" });
      setContributeOpen(false);
      setSelectedAssignment(null);
      load();
    } catch (e) {
      Toast.show({ type: "error", text1: getErrMsg(e) });
    } finally {
      setSaving(false);
    }
  };

  const onChangePlanStatus = (status: "closed" | "cancelled") => {
    Alert.alert(
      status === "closed" ? "Đóng quỹ" : "Hủy quỹ",
      status === "closed"
        ? "Sau khi đóng, quỹ sẽ không tiếp tục theo dõi đóng góp mới."
        : "Bạn có chắc muốn hủy quỹ này?",
      [
        { text: "Hủy", style: "cancel" },
        {
          text: status === "closed" ? "Đóng quỹ" : "Hủy quỹ",
          style: status === "cancelled" ? "destructive" : "default",
          onPress: async () => {
            try {
              await updateContributionPlan(groupId, planId, { status });

              Toast.show({
                type: "success",
                text1: status === "closed" ? "Đã đóng quỹ" : "Đã hủy quỹ",
              });

              load();
            } catch (e) {
              Toast.show({ type: "error", text1: getErrMsg(e) });
            }
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: ui.bg }]}>
        <ActivityIndicator color={GREEN} />
        <Text style={[styles.loadingText, { color: ui.muted }]}>
          Đang tải chi tiết quỹ...
        </Text>
      </View>
    );
  }

  if (!detail) {
    return (
      <View style={[styles.center, { backgroundColor: ui.bg }]}>
        <Ionicons name="alert-circle-outline" size={46} color={ui.danger} />
        <Text style={[styles.notFoundText, { color: ui.text }]}>
          Không tìm thấy quỹ đóng góp
        </Text>
        <Pressable
          onPress={() => nav.goBack()}
          style={[
            commonStyles.primaryBtn,
            { marginTop: 16, paddingHorizontal: 20, backgroundColor: GREEN },
          ]}
        >
          <Text style={commonStyles.primaryBtnText}>Quay lại</Text>
        </Pressable>
      </View>
    );
  }

  const statusColor =
    detail.status === "open"
      ? GREEN
      : detail.status === "closed"
        ? ui.warning
        : ui.danger;

  return (
    <View style={[commonStyles.root, { backgroundColor: ui.bg }]}>
      <View style={{ height: insets.top, backgroundColor: ui.bg }} />

      <View style={commonStyles.page}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => nav.goBack()} style={commonStyles.backBtn}>
            <Ionicons name="chevron-back" size={24} color={ui.text} />
          </Pressable>

          <View style={{ flex: 1 }}>
            <Text
              style={[commonStyles.h1, { color: ui.text }]}
              numberOfLines={1}
            >
              Chi tiết quỹ
            </Text>
            <Text
              style={[commonStyles.h2, { color: ui.muted }]}
              numberOfLines={1}
            >
              {detail.title}
            </Text>
          </View>

          <Pressable
            onPress={() =>
              nav.navigate("ContributionHistory", { groupId, planId })
            }
            style={[
              styles.roundBtn,
              { backgroundColor: ui.card, borderColor: ui.border },
              shadow,
            ]}
          >
            <Ionicons name="receipt-outline" size={18} color={GREEN} />
          </Pressable>

          {isOwner && detail.status === "open" && (
            <Pressable
              onPress={() => setAssignOpen(true)}
              style={[
                styles.roundBtn,
                { backgroundColor: GREEN, borderColor: GREEN },
              ]}
            >
              <Ionicons name="people-outline" size={18} color="#063B2B" />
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
          <View style={styles.heroTop}>
            <IconBubble icon={walletIcon} color={walletColor} size={54} />

            <View style={{ flex: 1 }}>
              <View style={styles.titleRow}>
                <Text
                  style={[styles.planTitle, { color: ui.text }]}
                  numberOfLines={1}
                >
                  {detail.title}
                </Text>

                <View
                  style={[
                    styles.statusPill,
                    { backgroundColor: `${statusColor}22` },
                  ]}
                >
                  <Text style={[styles.statusText, { color: statusColor }]}>
                    {detail.status}
                  </Text>
                </View>
              </View>

              <Text
                style={[styles.planDesc, { color: ui.muted }]}
                numberOfLines={2}
              >
                {detail.description || "Quỹ đóng góp của nhóm"}
              </Text>
            </View>
          </View>

          <View style={styles.moneyBlock}>
            <Text style={[styles.moneyLabel, { color: ui.muted }]}>
              Đã đóng
            </Text>
            <Text style={[styles.moneyValue, { color: ui.text }]}>
              {formatMoney(totalPaid)}
            </Text>
            <Text style={[styles.moneySub, { color: ui.muted }]}>
              Còn thiếu {formatMoney(remaining)} • Hạn đóng{" "}
              {formatDate(detail.dueDate)}
            </Text>
          </View>

          <View style={[styles.track, { backgroundColor: ui.input }]}>
            <View
              style={[
                styles.progress,
                { width: `${percent}%`, backgroundColor: walletColor },
              ]}
            />
          </View>

          <View style={styles.progressFooter}>
            <Text style={[styles.percentText, { color: ui.muted }]}>
              {percent.toFixed(1)}% hoàn thành
            </Text>
            <Text style={[styles.percentText, { color: ui.muted }]}>
              {paidCount}/{assignments.length} đã đủ
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <StatBox
            label="Đã đủ"
            value={paidCount}
            color={GREEN}
            ui={ui}
            shadow={shadow}
          />
          <StatBox
            label="Một phần"
            value={partialCount}
            color={ui.warning}
            ui={ui}
            shadow={shadow}
          />
          <StatBox
            label="Chưa đóng"
            value={unpaidCount}
            color={ui.danger}
            ui={ui}
            shadow={shadow}
          />
        </View>

        {isOwner && detail.status === "open" && (
          <View style={styles.planActions}>
            <Pressable
              onPress={() => onChangePlanStatus("closed")}
              style={[
                commonStyles.secondaryBtn,
                { flex: 1, backgroundColor: ui.input },
              ]}
            >
              <Text style={[commonStyles.secondaryBtnText, { color: ui.text }]}>
                Đóng quỹ
              </Text>
            </Pressable>

            <Pressable
              onPress={() => onChangePlanStatus("cancelled")}
              style={[
                commonStyles.secondaryBtn,
                { flex: 1, backgroundColor: "rgba(239,68,68,0.14)" },
              ]}
            >
              <Text
                style={[commonStyles.secondaryBtnText, { color: ui.danger }]}
              >
                Hủy quỹ
              </Text>
            </Pressable>
          </View>
        )}

        <Text style={[commonStyles.sectionTitle, { color: ui.text }]}>
          Thành viên đóng góp
        </Text>

        <FlatList
          data={assignments}
          keyExtractor={(item) => String(item.id)}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingBottom: insets.bottom + 90,
            flexGrow: assignments.length === 0 ? 1 : undefined,
          }}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Ionicons name="person-add-outline" size={58} color={GREEN} />
              <Text style={[styles.emptyTitle, { color: ui.text }]}>
                Chưa phân bổ thành viên
              </Text>
              <Text style={[styles.emptyDesc, { color: ui.muted }]}>
                Owner cần phân bổ số tiền cần đóng cho từng thành viên.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const name = getMemberName(item);

            const memberPercent =
              Number(item.expectedAmount || 0) > 0
                ? Math.min(
                    (Number(item.paidAmount || 0) /
                      Number(item.expectedAmount || 0)) *
                      100,
                    100,
                  )
                : 0;

            const itemStatusColor =
              item.status === "paid"
                ? GREEN
                : item.status === "partial"
                  ? ui.warning
                  : ui.danger;

            const memberRemain = Math.max(
              Number(item.expectedAmount || 0) - Number(item.paidAmount || 0),
              0,
            );

            return (
              <View
                style={[
                  styles.assignmentCard,
                  { backgroundColor: ui.card, borderColor: ui.border },
                  shadow,
                ]}
              >
                <View style={styles.assignmentTop}>
                  <FinAvatar
                    uri={item.avatarUrl}
                    name={name}
                    size={46}
                    bg={ui.input}
                    textColor={GREEN}
                    borderColor={ui.border}
                  />

                  <View style={{ flex: 1 }}>
                    <Text
                      style={[styles.memberName, { color: ui.text }]}
                      numberOfLines={1}
                    >
                      {name}
                    </Text>
                    <Text
                      style={[styles.memberMeta, { color: ui.muted }]}
                      numberOfLines={1}
                    >
                      Đã đóng {formatMoney(item.paidAmount)} /{" "}
                      {formatMoney(item.expectedAmount)}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statusPill,
                      { backgroundColor: `${itemStatusColor}22` },
                    ]}
                  >
                    <Text
                      style={[styles.statusText, { color: itemStatusColor }]}
                    >
                      {item.status}
                    </Text>
                  </View>
                </View>

                <View
                  style={[styles.smallTrack, { backgroundColor: ui.input }]}
                >
                  <View
                    style={[
                      styles.smallProgress,
                      {
                        width: `${memberPercent}%`,
                        backgroundColor: itemStatusColor,
                      },
                    ]}
                  />
                </View>

                <View style={styles.memberFooter}>
                  <Text style={[styles.memberRemain, { color: ui.muted }]}>
                    Còn thiếu {formatMoney(memberRemain)}
                  </Text>

                  {isOwner &&
                    detail.status === "open" &&
                    item.status !== "paid" && (
                      <Pressable
                        onPress={() => openRecord(item)}
                        style={[styles.recordBtn, { backgroundColor: GREEN }]}
                      >
                        <Ionicons name="add" size={14} color="#063B2B" />
                        <Text style={styles.recordBtnText}>Ghi nhận</Text>
                      </Pressable>
                    )}
                </View>
              </View>
            );
          }}
        />
      </View>

      <Modal
        visible={assignOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setAssignOpen(false)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: ui.overlay }]}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: ui.card, borderColor: ui.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: ui.text }]}>
              Phân bổ đóng góp
            </Text>
            <Text style={[styles.modalDesc, { color: ui.muted }]}>
              Nhập số tiền cần đóng cho mỗi thành viên hiện có trong nhóm.
            </Text>

            <Text style={[commonStyles.label, { color: ui.text }]}>
              Số tiền mỗi người
            </Text>
            <TextInput
              value={defaultAmount}
              onChangeText={setDefaultAmount}
              keyboardType="numeric"
              placeholder="3000000"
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

            <View style={styles.modalBtns}>
              <Pressable
                onPress={() => setAssignOpen(false)}
                style={[
                  commonStyles.secondaryBtn,
                  { flex: 1, backgroundColor: ui.input },
                ]}
              >
                <Text
                  style={[commonStyles.secondaryBtnText, { color: ui.text }]}
                >
                  Hủy
                </Text>
              </Pressable>

              <Pressable
                disabled={saving}
                onPress={onAutoAssign}
                style={[
                  commonStyles.primaryBtn,
                  {
                    flex: 1.3,
                    backgroundColor: GREEN,
                    opacity: saving ? 0.65 : 1,
                  },
                ]}
              >
                {saving ? (
                  <ActivityIndicator color="#063B2B" />
                ) : (
                  <Text style={commonStyles.primaryBtnText}>Phân bổ</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={contributeOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setContributeOpen(false)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: ui.overlay }]}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: ui.card, borderColor: ui.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: ui.text }]}>
              Ghi nhận đóng góp
            </Text>
            <Text style={[styles.modalDesc, { color: ui.muted }]}>
              Thành viên:{" "}
              {selectedAssignment ? getMemberName(selectedAssignment) : ""}
            </Text>

            <Text style={[commonStyles.label, { color: ui.text }]}>
              Số tiền
            </Text>
            <TextInput
              value={payAmount}
              onChangeText={setPayAmount}
              keyboardType="numeric"
              placeholder="1000000"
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
              Ghi chú
            </Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Đóng trước một phần"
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

            <View style={styles.modalBtns}>
              <Pressable
                onPress={() => setContributeOpen(false)}
                style={[
                  commonStyles.secondaryBtn,
                  { flex: 1, backgroundColor: ui.input },
                ]}
              >
                <Text
                  style={[commonStyles.secondaryBtnText, { color: ui.text }]}
                >
                  Hủy
                </Text>
              </Pressable>

              <Pressable
                disabled={saving}
                onPress={onRecordContribution}
                style={[
                  commonStyles.primaryBtn,
                  {
                    flex: 1.3,
                    backgroundColor: GREEN,
                    opacity: saving ? 0.65 : 1,
                  },
                ]}
              >
                {saving ? (
                  <ActivityIndicator color="#063B2B" />
                ) : (
                  <Text style={commonStyles.primaryBtnText}>Ghi nhận</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function StatBox({
  label,
  value,
  color,
  ui,
  shadow,
}: {
  label: string;
  value: number;
  color: string;
  ui: any;
  shadow: any;
}) {
  return (
    <View
      style={[
        styles.statBox,
        { backgroundColor: ui.card, borderColor: ui.border },
        shadow,
      ]}
    >
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: ui.muted }]}>{label}</Text>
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
  notFoundText: {
    marginTop: 12,
    fontFamily: "Faustina_700Bold",
    fontSize: 17,
  },
  headerRow: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  roundBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  heroCard: {
    marginTop: 14,
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  planTitle: {
    flex: 1,
    fontFamily: "Faustina_700Bold",
    fontSize: 17,
  },
  planDesc: {
    marginTop: 4,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
    lineHeight: 18,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 10.5,
    textTransform: "capitalize",
  },
  moneyBlock: {
    marginTop: 16,
  },
  moneyLabel: {
    fontFamily: "Faustina_500Medium",
    fontSize: 12.5,
  },
  moneyValue: {
    marginTop: 3,
    fontFamily: "Faustina_700Bold",
    fontSize: 28,
    letterSpacing: -0.5,
  },
  moneySub: {
    marginTop: 4,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
  },
  track: {
    marginTop: 13,
    height: 9,
    borderRadius: 999,
    overflow: "hidden",
  },
  progress: {
    height: "100%",
    borderRadius: 999,
  },
  progressFooter: {
    marginTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  percentText: {
    fontFamily: "Faustina_400Regular",
    fontSize: 12,
  },
  statsRow: {
    marginTop: 12,
    flexDirection: "row",
    gap: 10,
  },
  statBox: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: "center",
  },
  statValue: {
    fontFamily: "Faustina_700Bold",
    fontSize: 20,
  },
  statLabel: {
    marginTop: 2,
    fontFamily: "Faustina_400Regular",
    fontSize: 11.5,
  },
  planActions: {
    marginTop: 12,
    flexDirection: "row",
    gap: 12,
  },
  assignmentCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
  },
  assignmentTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  memberName: {
    fontFamily: "Faustina_700Bold",
    fontSize: 15,
  },
  memberMeta: {
    marginTop: 3,
    fontFamily: "Faustina_400Regular",
    fontSize: 12.5,
  },
  smallTrack: {
    marginTop: 13,
    height: 7,
    borderRadius: 999,
    overflow: "hidden",
  },
  smallProgress: {
    height: "100%",
    borderRadius: 999,
  },
  memberFooter: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  memberRemain: {
    flex: 1,
    fontFamily: "Faustina_400Regular",
    fontSize: 12,
  },
  recordBtn: {
    height: 32,
    borderRadius: 16,
    paddingHorizontal: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  recordBtnText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 11.5,
    color: "#063B2B",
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
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    padding: 22,
  },
  modalCard: {
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
  },
  modalTitle: {
    fontFamily: "Faustina_700Bold",
    fontSize: 18,
  },
  modalDesc: {
    marginTop: 7,
    fontFamily: "Faustina_400Regular",
    fontSize: 13,
    lineHeight: 19,
  },
  modalBtns: {
    flexDirection: "row",
    gap: 12,
    marginTop: 18,
  },
});
