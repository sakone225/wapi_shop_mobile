/**
 * WapiShop — ConversationScreen.tsx
 * src/screens/ConversationScreen.tsx
 *
 * Thread de messages pour un contact WhatsApp
 * Pagination, actions, suppression
 * Style cohérent avec ProductsScreen.tsx + ConversationsScreen.tsx
 */

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Animated,
    Linking,
    Modal,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Contact } from "./ConversationsScreen";

// ─── Config ───────────────────────────────────────────────────────────────────
const API_BASE = "https://aliadjame.com/api_what/route/conversations/index.php";

// ─── Tokens ───────────────────────────────────────────────────────────────────
const G = "#00C16A";
const G_DEEP = "#008F4C";
const INK = "#0A1628";
const SLATE = "#4A6580";
const SLATE_2 = "#7A92A8";
const SURFACE = "#F4F9F6";
const WHITE = "#FFFFFF";
const BORDER = "rgba(10,22,40,0.09)";
const AMBER = "#F59E0B";
const BLUE = "#3B82F6";
const RED = "#EF4444";

const AVATAR_COLORS = [
  "#00C16A",
  "#3B82F6",
  "#8B5CF6",
  "#F59E0B",
  "#EF4444",
  "#EC4899",
  "#14B8A6",
  "#F97316",
];

// ─── Types ────────────────────────────────────────────────────────────────────
interface Message {
  id: number;
  message: string;
  is_bot: boolean;
  has_media: boolean;
  action_declenchee?: string;
  created_at: string;
}

interface Pagination {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

interface ConversationScreenProps {
  contact: Contact;
  token?: string;
  onBack: () => void;
  onContactDeleted?: () => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function avatarBg(from: string): string {
  if (!from) return "#ccc";
  const sum = from.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

function avatarInitials(from: string): string {
  if (!from) return "?";
  const digits = from.replace(/\D/g, "");
  return digits.slice(-2) || "??";
}

function formatPhone(from: string): string {
  if (!from) return "—";
  const d = from.replace(/\D/g, "");
  if (d.length >= 11)
    return (
      "+" + d.slice(0, d.length - 8) + " " + d.slice(-8, -4) + " " + d.slice(-4)
    );
  return from;
}

function formatTime(dateStr: string): string {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatMsgDate(dateStr: string): string {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return "Aujourd'hui";
  if (date.toDateString() === yesterday.toDateString()) return "Hier";
  return date.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function showDateSep(messages: Message[], idx: number): boolean {
  if (idx === 0) return true;
  const prev = messages[idx - 1];
  const curr = messages[idx];
  return (
    new Date(prev.created_at).toDateString() !==
    new Date(curr.created_at).toDateString()
  );
}

// ─── BUBBLE ───────────────────────────────────────────────────────────────────
function MessageBubble({
  msg,
  contactBg,
  contactInitials,
  delay,
}: {
  msg: Message;
  contactBg: string;
  contactInitials: string;
  delay: number;
}) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 280,
      delay,
      useNativeDriver: true,
    }).start();
  }, []);

  const isBot = msg.is_bot;

  return (
    <Animated.View
      style={[
        styles.msgRow,
        isBot ? styles.msgRowBot : styles.msgRowUser,
        {
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [6, 0],
              }),
            },
          ],
        },
      ]}
    >
      {isBot ? (
        <View style={styles.msgAvatarBot}>
          <Text style={{ fontSize: 15 }}>🤖</Text>
        </View>
      ) : null}

      <View
        style={[styles.bubble, isBot ? styles.bubbleBot : styles.bubbleUser]}
      >
        <Text
          style={[
            styles.bubbleText,
            isBot ? styles.bubbleTextBot : styles.bubbleTextUser,
          ]}
        >
          {msg.message}
        </Text>
        <View style={styles.bubbleMeta}>
          {msg.action_declenchee ? (
            <View
              style={[
                styles.actionPill,
                isBot ? styles.actionPillBot : styles.actionPillUser,
              ]}
            >
              <Text
                style={[
                  styles.actionPillText,
                  isBot ? null : { color: "rgba(255,255,255,.9)" },
                ]}
              >
                {"⚡ " + msg.action_declenchee}
              </Text>
            </View>
          ) : null}
          {msg.has_media ? (
            <Text
              style={[
                styles.mediaBadge,
                !isBot && { color: "rgba(255,255,255,.7)" },
              ]}
            >
              🖼
            </Text>
          ) : null}
          <Text
            style={[
              styles.bubbleTime,
              !isBot && { color: "rgba(255,255,255,.65)" },
            ]}
          >
            {formatTime(msg.created_at)}
          </Text>
          <View
            style={[
              styles.roleTag,
              isBot ? styles.roleTagBot : styles.roleTagUser,
            ]}
          >
            <Text
              style={[
                styles.roleTagText,
                !isBot && { color: "rgba(255,255,255,.85)" },
              ]}
            >
              {isBot ? "Bot" : "User"}
            </Text>
          </View>
        </View>
      </View>

      {!isBot ? (
        <View style={[styles.msgAvatarUser, { backgroundColor: contactBg }]}>
          <Text style={styles.msgAvatarUserText}>{contactInitials}</Text>
        </View>
      ) : null}
    </Animated.View>
  );
}

// ─── CONVERSATION SCREEN ──────────────────────────────────────────────────────
export default function ConversationScreen({
  contact,
  token,
  onBack,
  onContactDeleted,
}: ConversationScreenProps) {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);

  const [messages, setMessages] = useState<Message[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    limit: 50,
    pages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [deleteModal, setDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [toast, setToast] = useState("");

  const contactBg = avatarBg(contact.whatsapp_from);
  const contactInitials = avatarInitials(contact.whatsapp_from);

  const authHeaders = useCallback(
    () => ({
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }),
    [token],
  );

  async function loadMessages(page = 1) {
    setLoading(true);
    setApiError("");
    try {
      const from = encodeURIComponent(contact.whatsapp_from);
      const res = await fetch(
        `${API_BASE}?action=messages&whatsapp_from=${from}&page=${page}&limit=50`,
        { headers: authHeaders() },
      );
      const data = await res.json();
      if (data.success) {
        setMessages(data.data || []);
        setPagination(
          data.pagination || { total: 0, page, limit: 50, pages: 1 },
        );
        // Scroll to bottom après chargement
        setTimeout(
          () => scrollRef.current?.scrollToEnd({ animated: false }),
          120,
        );
      } else {
        setApiError(data.error || "Erreur de chargement");
      }
    } catch {
      setApiError("Erreur réseau.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMessages(1);
  }, [contact.whatsapp_from]);

  async function doDelete() {
    setDeleteLoading(true);
    try {
      const from = encodeURIComponent(contact.whatsapp_from);
      const res = await fetch(
        `${API_BASE}?action=clear_contact&whatsapp_from=${from}`,
        { method: "DELETE", headers: authHeaders() },
      );
      const data = await res.json();
      if (data.success) {
        setDeleteModal(false);
        showToast("Conversation supprimée.");
        setTimeout(() => {
          onContactDeleted?.(); // met selectedContact à null dans le parent
          // onBack() supprimé — évite un second setState sur un composant démonté
        }, 800);
      } else {
        showToast(data.error || "Erreur lors de la suppression.");
      }
    } catch {
      showToast("Erreur réseau.");
    } finally {
      setDeleteLoading(false);
    }
  }

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  }

  function openWhatsApp() {
    const number = contact.whatsapp_from.replace(/\D/g, "").replace(/^00/, "");
    Linking.openURL(`https://wa.me/${number}`).catch(() =>
      showToast("Impossible d'ouvrir WhatsApp"),
    );
  }

  // Grouper par dates pour les séparateurs
  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* ── Header ──────────────────────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={onBack}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.backBtnText}>‹</Text>
        </TouchableOpacity>

        <View style={[styles.headerAvatar, { backgroundColor: contactBg }]}>
          <Text style={styles.headerAvatarText}>{contactInitials}</Text>
          <View
            style={[
              styles.headerAvatarDot,
              { backgroundColor: contact.last_role === "bot" ? AMBER : BLUE },
            ]}
          />
        </View>

        <View style={styles.headerInfo}>
          <Text style={styles.headerPhone}>
            {formatPhone(contact.whatsapp_from)}
          </Text>
          <Text style={styles.headerMeta}>
            {contact.total_messages +
              " msgs · " +
              contact.messages_user +
              " user · " +
              contact.messages_bot +
              " bot"}
          </Text>
        </View>

        <TouchableOpacity style={styles.waBtn} onPress={openWhatsApp}>
          <Text style={{ fontSize: 18 }}>💬</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={() => setDeleteModal(true)}
        >
          <Text style={{ fontSize: 16 }}>🗑️</Text>
        </TouchableOpacity>
      </View>

      {/* Actions récentes */}
      {contact.actions_recentes && contact.actions_recentes.length > 0 ? (
        <View style={styles.actionsBar}>
          <Text style={styles.actionsBarLabel}>Actions :</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 5 }}
          >
            {contact.actions_recentes.map((a) => (
              <View key={a} style={styles.actionPillBar}>
                <Text style={styles.actionPillBarText}>{"⚡ " + a}</Text>
              </View>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {/* Error */}
      {!!apiError ? (
        <View style={styles.errBanner}>
          <Text style={styles.errText}>{"⚠️ " + apiError}</Text>
          <TouchableOpacity onPress={() => setApiError("")}>
            <Text style={styles.errClose}>✕</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* ── Messages ────────────────────────────────────────────── */}
      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={G} />
          <Text style={styles.loadingText}>Chargement des messages…</Text>
        </View>
      ) : (
        <ScrollView
          ref={scrollRef}
          style={styles.messagesScroll}
          contentContainerStyle={[
            styles.messagesContent,
            { paddingBottom: insets.bottom + 16 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* Pagination - page précédente */}
          {pagination.page > 1 ? (
            <TouchableOpacity
              style={styles.pagBtn}
              onPress={() => loadMessages(pagination.page - 1)}
            >
              <Text style={styles.pagBtnText}>‹ Messages précédents</Text>
            </TouchableOpacity>
          ) : null}

          {messages.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={{ fontSize: 36, marginBottom: 10 }}>💬</Text>
              <Text style={styles.emptyTitle}>Aucun message</Text>
              <Text style={styles.emptySub}>
                Ce contact n'a pas encore de messages enregistrés.
              </Text>
            </View>
          ) : null}

          {messages.map((msg, idx) => (
            <View key={msg.id}>
              {showDateSep(messages, idx) ? (
                <View style={styles.dateSep}>
                  <View style={styles.dateSepLine} />
                  <View style={styles.dateSepLabel}>
                    <Text style={styles.dateSepText}>
                      {formatMsgDate(msg.created_at)}
                    </Text>
                  </View>
                </View>
              ) : null}
              <MessageBubble
                msg={msg}
                contactBg={contactBg}
                contactInitials={contactInitials}
                delay={Math.min(idx * 30, 300)}
              />
            </View>
          ))}

          {/* Pagination info + page suivante */}
          {pagination.pages > 1 ? (
            <View style={styles.pagRow}>
              {pagination.page < pagination.pages ? (
                <TouchableOpacity
                  style={styles.pagBtn}
                  onPress={() => loadMessages(pagination.page + 1)}
                >
                  <Text style={styles.pagBtnText}>Messages suivants ›</Text>
                </TouchableOpacity>
              ) : null}
              <Text style={styles.pagInfo}>
                {"Page " +
                  pagination.page +
                  " / " +
                  pagination.pages +
                  " · " +
                  pagination.total +
                  " messages"}
              </Text>
            </View>
          ) : null}
        </ScrollView>
      )}

      {/* ── Modal suppression ───────────────────────────────────── */}
      <Modal
        visible={deleteModal}
        transparent
        animationType="fade"
        onRequestClose={() => !deleteLoading && setDeleteModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modal}>
            <Text style={{ fontSize: 40, marginBottom: 14 }}>🗑️</Text>
            <Text style={styles.modalTitle}>
              {"Supprimer la conversation avec " +
                formatPhone(contact.whatsapp_from) +
                " ?"}
            </Text>
            <Text style={styles.modalDesc}>
              Tous les messages de ce contact seront définitivement supprimés.
              Cette action est irréversible.
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setDeleteModal(false)}
                disabled={deleteLoading}
              >
                <Text style={styles.modalCancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirm}
                onPress={doDelete}
                disabled={deleteLoading}
              >
                {deleteLoading ? (
                  <ActivityIndicator size="small" color={WHITE} />
                ) : (
                  <Text style={styles.modalConfirmText}>Supprimer</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Toast ───────────────────────────────────────────────── */}
      {!!toast ? (
        <Animated.View style={[styles.toast, { bottom: insets.bottom + 16 }]}>
          <Text style={styles.toastText}>{"✓ " + toast}</Text>
        </Animated.View>
      ) : null}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const SHADOW = {
  shadowColor: "rgba(10,22,40,0.10)",
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 1,
  shadowRadius: 14,
  elevation: 4,
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: SURFACE },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: WHITE,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
    paddingHorizontal: 14,
    paddingVertical: 12,
    ...SHADOW,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  backBtnText: {
    fontSize: 28,
    color: G_DEEP,
    fontWeight: "300",
    lineHeight: 34,
  },

  headerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    position: "relative",
  },
  headerAvatarText: { fontSize: 13, fontWeight: "700", color: WHITE },
  headerAvatarDot: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: WHITE,
  },

  headerInfo: { flex: 1, minWidth: 0 },
  headerPhone: { fontSize: 14, fontWeight: "700", color: INK },
  headerMeta: { fontSize: 11, color: SLATE_2, marginTop: 2 },

  waBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(37,211,102,.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  deleteBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(239,68,68,.08)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(239,68,68,.15)",
  },

  actionsBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: "rgba(0,193,106,.04)",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  actionsBarLabel: {
    fontSize: 10.5,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.07,
    color: SLATE_2,
    flexShrink: 0,
  },
  actionPillBar: {
    backgroundColor: "rgba(0,193,106,.1)",
    borderRadius: 50,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: "rgba(0,193,106,.2)",
  },
  actionPillBarText: { fontSize: 11, fontWeight: "600", color: G_DEEP },

  errBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(239,68,68,.07)",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(239,68,68,.18)",
    padding: 12,
    gap: 8,
  },
  errText: { flex: 1, fontSize: 13, color: "#7F1D1D" },
  errClose: { fontSize: 13, color: RED, fontWeight: "600" },

  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  loadingText: { fontSize: 13, color: SLATE },

  messagesScroll: { flex: 1 },
  messagesContent: { paddingHorizontal: 14, paddingTop: 12, gap: 2 },

  emptyState: { paddingVertical: 60, alignItems: "center" },
  emptyTitle: { fontSize: 15, fontWeight: "700", color: INK, marginBottom: 6 },
  emptySub: { fontSize: 13, color: SLATE, textAlign: "center" },

  // Date separator
  dateSep: {
    position: "relative",
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 14,
  },
  dateSepLine: { flex: 1, height: 1, backgroundColor: BORDER },
  dateSepLabel: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  dateSepText: {
    fontSize: 11,
    fontWeight: "600",
    color: SLATE_2,
    backgroundColor: SURFACE,
    paddingHorizontal: 10,
  },

  // Message row
  msgRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    marginVertical: 2,
  },
  msgRowBot: { justifyContent: "flex-start" },
  msgRowUser: { justifyContent: "flex-end" },

  msgAvatarBot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(245,158,11,.12)",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  msgAvatarUser: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  msgAvatarUserText: { fontSize: 11, fontWeight: "700", color: WHITE },

  bubble: {
    maxWidth: "72%",
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 16,
  },
  bubbleBot: {
    backgroundColor: WHITE,
    borderWidth: 1,
    borderColor: BORDER,
    borderBottomLeftRadius: 4,
  },
  bubbleUser: {
    backgroundColor: G,
    borderBottomRightRadius: 4,
  },
  bubbleText: { fontSize: 13.5, lineHeight: 20, fontWeight: "400" },
  bubbleTextBot: { color: INK },
  bubbleTextUser: { color: WHITE },
  bubbleMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 5,
    flexWrap: "wrap",
  },

  actionPill: { borderRadius: 4, paddingHorizontal: 6, paddingVertical: 1 },
  actionPillBot: { backgroundColor: "rgba(0,193,106,.12)" },
  actionPillUser: { backgroundColor: "rgba(255,255,255,.2)" },
  actionPillText: { fontSize: 10, fontWeight: "700", color: G_DEEP },

  mediaBadge: { fontSize: 10, color: SLATE_2 },

  bubbleTime: { fontSize: 10, color: SLATE_2 },

  roleTag: { borderRadius: 50, paddingHorizontal: 6, paddingVertical: 1 },
  roleTagBot: { backgroundColor: "rgba(245,158,11,.12)" },
  roleTagUser: { backgroundColor: "rgba(255,255,255,.2)" },
  roleTagText: {
    fontSize: 9,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    color: "#92400E",
  },

  // Pagination
  pagRow: { alignItems: "center", paddingVertical: 12, gap: 6 },
  pagBtn: {
    backgroundColor: WHITE,
    borderRadius: 50,
    borderWidth: 1,
    borderColor: BORDER,
    paddingHorizontal: 18,
    paddingVertical: 9,
    ...SHADOW,
  },
  pagBtnText: { fontSize: 13, fontWeight: "500", color: INK },
  pagInfo: { fontSize: 11, color: SLATE_2 },

  // Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(10,22,40,.55)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  modal: {
    backgroundColor: WHITE,
    borderRadius: 22,
    padding: 30,
    width: "100%",
    maxWidth: 360,
    alignItems: "center",
    borderWidth: 1,
    borderColor: BORDER,
    shadowColor: "rgba(10,22,40,.22)",
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 1,
    shadowRadius: 60,
    elevation: 20,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: INK,
    textAlign: "center",
    marginBottom: 10,
    lineHeight: 22,
  },
  modalDesc: {
    fontSize: 13,
    color: SLATE,
    lineHeight: 20,
    textAlign: "center",
    marginBottom: 24,
    fontWeight: "300",
  },
  modalActions: { flexDirection: "row", gap: 10, width: "100%" },
  modalCancel: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: BORDER,
    alignItems: "center",
  },
  modalCancelText: { fontSize: 14, fontWeight: "500", color: INK },
  modalConfirm: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: RED,
    alignItems: "center",
    justifyContent: "center",
  },
  modalConfirmText: { fontSize: 14, fontWeight: "700", color: WHITE },

  // Toast
  toast: {
    position: "absolute",
    left: 20,
    right: 20,
    backgroundColor: G,
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: G,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 10,
  },
  toastText: { color: WHITE, fontSize: 13, fontWeight: "600" },
});
