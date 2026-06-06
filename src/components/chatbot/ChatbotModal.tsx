import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";

import TypingDots from "./TypingDots";
import {
  askChatbot,
  getChatSession,
  listChatSessions,
} from "../../services/chatbot";
import { fetchMe, Me } from "../../services/profile";
import { useTheme } from "../../theme/ThemeContext";

type Sender = "user" | "assistant" | "system";

type UiMessage = {
  id?: string;
  sender: Sender;
  content: string;
  created_at?: string;
  _tempId?: string;
  _pending?: boolean;
  _typing?: boolean;
  _display?: string;
};

type Props = {
  visible: boolean;
  onClose: () => void;
};

const GREEN = "#4EECA5";

const SUGGESTIONS = [
  "Tháng này chi tiêu bao nhiêu?",
  "Top 3 khoản chi lớn nhất",
  "Tôi chi bao nhiêu cho ăn uống?",
  "Gợi ý tiết kiệm tháng này",
];

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || "";

function nowIso() {
  return new Date().toISOString();
}

function makeTempId() {
  return `tmp_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function normalizeAvatarUri(uri?: string | null) {
  if (!uri) return "";
  const clean = String(uri).trim();
  if (!clean) return "";
  if (clean.startsWith("http://") || clean.startsWith("https://")) return clean;
  if (clean.startsWith("/")) return `${API_BASE_URL}${clean}`;
  return clean;
}

function formatTime(value?: string) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return `${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes(),
  ).padStart(2, "0")}`;
}

export default function ChatbotModal({ visible, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const { mode } = useTheme();
  const isDark = mode === "dark";

  const ui = useMemo(() => {
    return isDark
      ? {
          backdrop: "rgba(2,6,23,0.72)",
          panel: "#020617",
          card: "rgba(15,23,42,0.98)",
          card2: "rgba(30,41,59,0.82)",
          input: "rgba(30,41,59,0.94)",
          text: "rgba(248,250,252,0.98)",
          muted: "rgba(148,163,184,0.86)",
          subtle: "rgba(148,163,184,0.55)",
          border: "rgba(148,163,184,0.26)",
          botBubble: "rgba(15,23,42,0.96)",
          botBorder: "rgba(148,163,184,0.22)",
          userText: "#063B2B",
          bodyBg: "#020617",
        }
      : {
          backdrop: "rgba(15,23,42,0.42)",
          panel: "#F3F6F5",
          card: "#FFFFFF",
          card2: "#F8FAFC",
          input: "#EEF3F1",
          text: "#0F172A",
          muted: "rgba(15,23,42,0.58)",
          subtle: "rgba(15,23,42,0.36)",
          border: "rgba(15,23,42,0.08)",
          botBubble: "#FFFFFF",
          botBorder: "rgba(15,23,42,0.08)",
          userText: "#063B2B",
          bodyBg: "#F3F6F5",
        };
  }, [isDark]);

  const listRef = useRef<FlatList<UiMessage>>(null);
  const typeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hasLoadedRef = useRef(false);

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [text, setText] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [me, setMe] = useState<Me | null>(null);

  const userAvatar = useMemo(() => {
    const raw =
      (me as any)?.avatar_url ??
      (me as any)?.avatarUrl ??
      (me as any)?.avatar ??
      null;

    return normalizeAvatarUri(raw);
  }, [me]);

  const userInitial = useMemo(() => {
    const src =
      (me as any)?.user_name ??
      (me as any)?.fullName ??
      (me as any)?.email ??
      "U";

    return String(src).trim()[0]?.toUpperCase() || "U";
  }, [me]);

  const scrollToEnd = useCallback(() => {
    requestAnimationFrame(() => {
      listRef.current?.scrollToEnd({ animated: true });
    });
  }, []);

  const clearTypewriter = useCallback(() => {
    if (typeTimerRef.current) {
      clearInterval(typeTimerRef.current);
      typeTimerRef.current = null;
    }
  }, []);

  const runTypewriter = useCallback(
    (fullText: string, msgTempId: string) => {
      clearTypewriter();

      let i = 0;
      const speed = fullText.length > 280 ? 7 : 13;

      typeTimerRef.current = setInterval(() => {
        i += 1;

        setMessages((prev) =>
          prev.map((m) =>
            m._tempId === msgTempId
              ? {
                  ...m,
                  _display: fullText.slice(0, i),
                }
              : m,
          ),
        );

        if (i >= fullText.length) clearTypewriter();
      }, speed);
    },
    [clearTypewriter],
  );

  const seedWelcome = useCallback(() => {
    setMessages([
      {
        sender: "assistant",
        content:
          "Chào bạn, mình là trợ lý tài chính BudgetF. Bạn có thể hỏi mình về chi tiêu, ví, danh mục hoặc cách tiết kiệm nhé.",
        _display:
          "Chào bạn, mình là trợ lý tài chính BudgetF. Bạn có thể hỏi mình về chi tiêu, ví, danh mục hoặc cách tiết kiệm nhé.",
        created_at: nowIso(),
      },
    ]);
  }, []);

  const loadLatestSession = useCallback(async () => {
    setLoading(true);

    try {
      const sessions = await listChatSessions();
      const latest = sessions?.[0];

      if (!latest?.id) {
        setSessionId(null);
        seedWelcome();
        return;
      }

      setSessionId(latest.id);

      const detail = await getChatSession(latest.id);

      const msgs: UiMessage[] = (detail.messages ?? []).map((m: any) => ({
        id: m.id,
        sender: m.sender,
        content: m.content,
        created_at: m.created_at ?? nowIso(),
        _display: m.content,
      }));

      if (msgs.length === 0) seedWelcome();
      else setMessages(msgs);
    } catch (e: any) {
      seedWelcome();
      Alert.alert("Lỗi", e?.message ?? "Không tải được lịch sử chat.");
    } finally {
      setLoading(false);
      setTimeout(scrollToEnd, 80);
    }
  }, [scrollToEnd, seedWelcome]);

  useEffect(() => {
    if (visible) {
      Keyboard.dismiss();

      if (!hasLoadedRef.current) {
        hasLoadedRef.current = true;

        (async () => {
          try {
            const profile = await fetchMe().catch(() => null);
            if (profile) setMe(profile);
          } finally {
            loadLatestSession();
          }
        })();
      } else {
        setTimeout(scrollToEnd, 80);
      }
    } else {
      clearTypewriter();
    }
  }, [visible, clearTypewriter, loadLatestSession, scrollToEnd]);

  const close = () => {
    Keyboard.dismiss();
    onClose();
  };

  const startNewChat = () => {
    clearTypewriter();
    setSessionId(null);
    setShowSuggestions(true);
    seedWelcome();
    setTimeout(scrollToEnd, 80);
  };

  const appendTypingBubble = () => {
    const id = makeTempId();

    setMessages((prev) => [
      ...prev,
      {
        _tempId: id,
        sender: "assistant",
        content: "",
        _typing: true,
        created_at: nowIso(),
      },
    ]);

    setTimeout(scrollToEnd, 40);
    return id;
  };

  const removeTypingBubble = (typingId: string) => {
    setMessages((prev) => prev.filter((m) => m._tempId !== typingId));
  };

  const send = useCallback(
    async (overrideText?: string) => {
      const question = (overrideText ?? text).trim();
      if (!question || sending) return;

      Keyboard.dismiss();
      setText("");
      setShowSuggestions(false);

      const userId = makeTempId();

      setMessages((prev) => [
        ...prev,
        {
          _tempId: userId,
          sender: "user",
          content: question,
          _display: question,
          _pending: true,
          created_at: nowIso(),
        },
      ]);

      setTimeout(scrollToEnd, 40);

      setSending(true);
      const typingId = appendTypingBubble();

      try {
        const res = await askChatbot({
          message: question,
          sessionId,
        });

        if (res.sessionId && res.sessionId !== sessionId) {
          setSessionId(res.sessionId);
        }

        setMessages((prev) =>
          prev.map((m) =>
            m._tempId === userId
              ? {
                  ...m,
                  _pending: false,
                }
              : m,
          ),
        );

        removeTypingBubble(typingId);

        const reply =
          res.reply || "Mình chưa nhận được câu trả lời từ máy chủ.";
        const botId = makeTempId();

        setMessages((prev) => [
          ...prev,
          {
            _tempId: botId,
            sender: "assistant",
            content: reply,
            _display: "",
            created_at: nowIso(),
          },
        ]);

        setTimeout(scrollToEnd, 40);
        runTypewriter(reply, botId);
      } catch (e: any) {
        removeTypingBubble(typingId);

        setMessages((prev) =>
          prev.map((m) =>
            m._tempId === userId
              ? {
                  ...m,
                  _pending: false,
                }
              : m,
          ),
        );

        Alert.alert("Lỗi", e?.message ?? "Không gửi được tin nhắn.");
      } finally {
        setSending(false);
      }
    },
    [appendTypingBubble, runTypewriter, scrollToEnd, sending, sessionId, text],
  );

  const BotAvatar = () => (
    <LinearGradient
      colors={["#4EECA5", "#22C55E", "#0F766E"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.botAvatar}
    >
      <Ionicons name="sparkles-outline" size={15} color="#063B2B" />
    </LinearGradient>
  );

  const UserAvatar = () => {
    if (userAvatar) {
      return (
        <View style={[styles.userAvatar, { borderColor: ui.border }]}>
          <Image source={{ uri: userAvatar }} style={styles.avatarImg} />
        </View>
      );
    }

    return (
      <View
        style={[
          styles.userAvatar,
          {
            backgroundColor: ui.input,
            borderColor: ui.border,
          },
        ]}
      >
        <Text style={[styles.userInitial, { color: GREEN }]}>
          {userInitial}
        </Text>
      </View>
    );
  };

  const renderItem = ({ item }: { item: UiMessage }) => {
    const isUser = item.sender === "user";

    if (item._typing) {
      return (
        <View style={[styles.messageRow, styles.leftRow]}>
          <BotAvatar />

          <View
            style={[
              styles.botBubble,
              {
                backgroundColor: ui.botBubble,
                borderColor: ui.botBorder,
              },
            ]}
          >
            <TypingDots color={ui.muted} />
          </View>
        </View>
      );
    }

    const shown = item._display ?? item.content;

    if (isUser) {
      return (
        <View style={[styles.messageRow, styles.rightRow]}>
          <View style={styles.userBubble}>
            <Text style={styles.userMessage}>{shown}</Text>

            <Text style={styles.userTime}>{formatTime(item.created_at)}</Text>
          </View>

          <UserAvatar />
        </View>
      );
    }

    return (
      <View style={[styles.messageRow, styles.leftRow]}>
        <BotAvatar />

        <View
          style={[
            styles.botBubble,
            {
              backgroundColor: ui.botBubble,
              borderColor: ui.botBorder,
            },
          ]}
        >
          <Text style={[styles.botName, { color: GREEN }]}>BudgetF AI</Text>

          <Text style={[styles.botMessage, { color: ui.text }]}>{shown}</Text>

          <Text style={[styles.botTime, { color: ui.subtle }]}>
            {formatTime(item.created_at)}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={close}
    >
      <Pressable
        style={[styles.backdrop, { backgroundColor: ui.backdrop }]}
        onPress={close}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.wrap}
      >
        <View
          style={[
            styles.panel,
            {
              backgroundColor: ui.panel,
              borderColor: ui.border,
              paddingBottom: Math.max(insets.bottom, 10),
            },
          ]}
        >
          <LinearGradient
            colors={["#4EECA5", "#22C55E", "#0F766E"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.header}
          >
            <View style={styles.headerIcon}>
              <Ionicons name="chatbubbles" size={20} color="#063B2B" />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle}>BudgetF AI</Text>
              <View style={styles.statusRow}>
                <View style={styles.onlineDot} />
                <Text style={styles.headerSub}>Trợ lý tài chính cá nhân</Text>
              </View>
            </View>

            <Pressable onPress={startNewChat} style={styles.headerBtn}>
              <Ionicons name="refresh-outline" size={17} color="#063B2B" />
            </Pressable>

            <Pressable onPress={close} style={styles.headerBtn}>
              <Ionicons name="close" size={18} color="#063B2B" />
            </Pressable>
          </LinearGradient>

          <View
            style={[styles.suggestionArea, { borderBottomColor: ui.border }]}
          >
            <View style={styles.suggestionTop}>
              <Text style={[styles.suggestionTitle, { color: ui.text }]}>
                Gợi ý nhanh
              </Text>

              <Pressable
                onPress={() => setShowSuggestions((prev) => !prev)}
                style={[
                  styles.collapseBtn,
                  {
                    backgroundColor: ui.input,
                    borderColor: ui.border,
                  },
                ]}
              >
                <Ionicons
                  name={showSuggestions ? "chevron-up" : "chevron-down"}
                  size={15}
                  color={ui.muted}
                />
              </Pressable>
            </View>

            {showSuggestions && (
              <View style={styles.suggestionList}>
                {SUGGESTIONS.map((item) => (
                  <Pressable
                    key={item}
                    onPress={() => send(item)}
                    style={({ pressed }) => [
                      styles.suggestionChip,
                      {
                        backgroundColor: pressed
                          ? "rgba(78,236,165,0.28)"
                          : "rgba(78,236,165,0.15)",
                        borderColor: "rgba(78,236,165,0.34)",
                      },
                    ]}
                  >
                    <Ionicons name="flash-outline" size={13} color={GREEN} />
                    <Text style={[styles.suggestionText, { color: ui.text }]}>
                      {item}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>

          <View style={[styles.body, { backgroundColor: ui.bodyBg }]}>
            {loading ? (
              <View style={styles.loadingWrap}>
                <ActivityIndicator color={GREEN} />
                <Text style={[styles.loadingText, { color: ui.muted }]}>
                  Đang tải hội thoại...
                </Text>
              </View>
            ) : (
              <FlatList
                ref={listRef}
                data={messages}
                keyExtractor={(item, idx) =>
                  item.id ?? item._tempId ?? String(idx)
                }
                renderItem={renderItem}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.listContent}
                onContentSizeChange={scrollToEnd}
              />
            )}
          </View>

          <View
            style={[
              styles.inputBar,
              {
                backgroundColor: ui.panel,
                borderTopColor: ui.border,
              },
            ]}
          >
            <View
              style={[
                styles.inputWrap,
                {
                  backgroundColor: ui.input,
                  borderColor: ui.border,
                },
              ]}
            >
              <TextInput
                value={text}
                onChangeText={setText}
                placeholder="Hỏi về chi tiêu của bạn..."
                placeholderTextColor={ui.muted}
                multiline
                returnKeyType="send"
                onSubmitEditing={() => send()}
                style={[styles.input, { color: ui.text }]}
              />

              <Pressable
                onPress={() => send()}
                disabled={!text.trim() || sending}
                style={[
                  styles.sendBtn,
                  {
                    backgroundColor: text.trim()
                      ? GREEN
                      : "rgba(148,163,184,0.18)",
                    opacity: sending ? 0.65 : 1,
                  },
                ]}
              >
                {sending ? (
                  <ActivityIndicator size="small" color="#063B2B" />
                ) : (
                  <Ionicons
                    name="send"
                    size={17}
                    color={text.trim() ? "#063B2B" : ui.muted}
                  />
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
  },
  wrap: {
    position: "absolute",
    left: 12,
    right: 12,
    top: 72,
    bottom: 12,
  },
  panel: {
    flex: 1,
    borderRadius: 28,
    overflow: "hidden",
    borderWidth: 1,
    shadowColor: "#000",
    shadowOpacity: 0.26,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 14,
  },
  header: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: 17,
    backgroundColor: "rgba(255,255,255,0.38)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontFamily: "Faustina_700Bold",
    fontSize: 18,
    color: "#063B2B",
    letterSpacing: -0.2,
  },
  statusRow: {
    marginTop: 2,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 99,
    backgroundColor: "#063B2B",
  },
  headerSub: {
    fontFamily: "Faustina_500Medium",
    fontSize: 12,
    color: "rgba(6,59,43,0.76)",
  },
  headerBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(255,255,255,0.36)",
    alignItems: "center",
    justifyContent: "center",
  },
  suggestionArea: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  suggestionTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  suggestionTitle: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13,
  },
  collapseBtn: {
    width: 27,
    height: 27,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  suggestionList: {
    marginTop: 10,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  suggestionChip: {
    maxWidth: "100%",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  suggestionText: {
    fontFamily: "Faustina_600SemiBold",
    fontSize: 12,
  },
  body: {
    flex: 1,
  },
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  loadingText: {
    fontFamily: "Faustina_500Medium",
    fontSize: 13,
  },
  listContent: {
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 14,
    gap: 10,
  },
  messageRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  leftRow: {
    justifyContent: "flex-start",
    paddingRight: 44,
  },
  rightRow: {
    justifyContent: "flex-end",
    paddingLeft: 44,
  },
  botAvatar: {
    width: 34,
    height: 34,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  userAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    overflow: "hidden",
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImg: {
    width: "100%",
    height: "100%",
  },
  userInitial: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13,
  },
  botBubble: {
    maxWidth: "100%",
    borderRadius: 20,
    borderBottomLeftRadius: 7,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  userBubble: {
    maxWidth: "100%",
    borderRadius: 20,
    borderBottomRightRadius: 7,
    backgroundColor: GREEN,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  botName: {
    fontFamily: "Faustina_700Bold",
    fontSize: 11.5,
    marginBottom: 3,
  },
  botMessage: {
    fontFamily: "Faustina_400Regular",
    fontSize: 14,
    lineHeight: 20,
  },
  userMessage: {
    fontFamily: "Faustina_500Medium",
    fontSize: 14,
    lineHeight: 20,
    color: "#063B2B",
  },
  botTime: {
    alignSelf: "flex-end",
    marginTop: 5,
    fontFamily: "Faustina_400Regular",
    fontSize: 10.5,
  },
  userTime: {
    alignSelf: "flex-end",
    marginTop: 5,
    fontFamily: "Faustina_400Regular",
    fontSize: 10.5,
    color: "rgba(6,59,43,0.7)",
  },
  inputBar: {
    borderTopWidth: 1,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 8,
  },
  inputWrap: {
    minHeight: 50,
    borderRadius: 25,
    borderWidth: 1,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 6,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  input: {
    flex: 1,
    maxHeight: 110,
    paddingVertical: 8,
    fontFamily: "Faustina_500Medium",
    fontSize: 14,
    lineHeight: 19,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
});
