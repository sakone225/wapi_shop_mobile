/**
 * WapiShop — ConversationsScreen.tsx
 * src/screens/ConversationsScreen.tsx
 *
 * Liste des contacts WhatsApp + KPIs + recherche
 * Style cohérent avec ProductsScreen.tsx
 */

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Animated,
    Dimensions,
    RefreshControl,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// ─── Config ───────────────────────────────────────────────────────────────────
const API_BASE = "https://aliadjame.com/api_what/route/conversations/index.php";
const { width: SW } = Dimensions.get("window");

// ─── Tokens (identiques à ProductsScreen) ────────────────────────────────────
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
const VIOLET = "#8B5CF6";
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
export interface Contact {
  whatsapp_from: string;
  total_messages: number;
  messages_user: number;
  messages_bot: number;
  last_message: string;
  last_role: "user" | "bot";
  last_activity: string;
  has_media_count: number;
  actions_recentes?: string[];
}

interface Stats {
  total_contacts: number;
  total_messages: number;
  messages_user: number;
  messages_bot: number;
}

interface ConversationsScreenProps {
  token?: string;
  user?: any;
  onSelectContact?: (contact: Contact) => void;
  onBack?: () => void;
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

function truncate(str: string, max: number): string {
  if (!str) return "";
  return str.length > max ? str.slice(0, max) + "…" : str;
}

function timeAgo(dateStr: string): string {
  if (!dateStr) return "";
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "maintenant";
  if (m < 60) return `${m}min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}j`;
  return new Date(dateStr).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
  });
}

// ─── KPI CARD ─────────────────────────────────────────────────────────────────
function KpiCard({
  icon,
  label,
  value,
  accent,
  pct,
  delay,
}: {
  icon: string;
  label: string;
  value: number;
  accent: string;
  pct: number;
  delay: number;
}) {
  const anim = useRef(new Animated.Value(0)).current;
  const barW = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(anim, {
        toValue: 1,
        duration: 420,
        delay,
        useNativeDriver: true,
      }),
      Animated.timing(barW, {
        toValue: pct,
        duration: 700,
        delay: delay + 200,
        useNativeDriver: false,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={[
        styles.kpi,
        {
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [10, 0],
              }),
            },
          ],
        },
      ]}
    >
      <View style={[styles.kpiIcon, { backgroundColor: `${accent}18` }]}>
        <Text style={{ fontSize: 18 }}>{icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.kpiVal}>{value.toLocaleString("fr-FR")}</Text>
        <Text style={styles.kpiLabel}>{label}</Text>
      </View>
      <View style={styles.kpiBarTrack}>
        <Animated.View
          style={[
            styles.kpiBarFill,
            {
              backgroundColor: accent,
              width: barW.interpolate({
                inputRange: [0, 100],
                outputRange: ["0%", "100%"],
              }),
            },
          ]}
        />
      </View>
    </Animated.View>
  );
}

// ─── CONTACT ROW ─────────────────────────────────────────────────────────────
function ContactRow({
  contact,
  onPress,
  delay,
}: {
  contact: Contact;
  onPress: () => void;
  delay: number;
}) {
  const anim = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const bg = avatarBg(contact.whatsapp_from);
  const initials = avatarInitials(contact.whatsapp_from);
  const isBot = contact.last_role === "bot";

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 380,
      delay,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <Animated.View
      style={{
        opacity: anim,
        transform: [
          {
            translateY: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [8, 0],
            }),
          },
          { scale },
        ],
      }}
    >
      <TouchableOpacity
        style={styles.contactRow}
        onPress={onPress}
        activeOpacity={0.85}
        onPressIn={() =>
          Animated.spring(scale, {
            toValue: 0.98,
            useNativeDriver: true,
            tension: 300,
          }).start()
        }
        onPressOut={() =>
          Animated.spring(scale, {
            toValue: 1,
            useNativeDriver: true,
            tension: 300,
          }).start()
        }
      >
        {/* Avatar */}
        <View style={[styles.avatar, { backgroundColor: bg }]}>
          <Text style={styles.avatarText}>{initials}</Text>
          {/* Dot : bleu=user, ambre=bot */}
          <View
            style={[
              styles.avatarDot,
              { backgroundColor: isBot ? AMBER : BLUE },
            ]}
          />
        </View>

        {/* Info */}
        <View style={styles.contactInfo}>
          <View style={styles.contactInfoTop}>
            <Text style={styles.contactPhone}>
              {formatPhone(contact.whatsapp_from)}
            </Text>
            <Text style={styles.contactTime}>
              {timeAgo(contact.last_activity)}
            </Text>
          </View>

          <View style={styles.previewRow}>
            <View
              style={[
                styles.roleDot,
                { backgroundColor: isBot ? AMBER : BLUE },
              ]}
            />
            <Text style={styles.previewText} numberOfLines={1}>
              {truncate(contact.last_message, 45)}
            </Text>
          </View>

          {/* Chips */}
          <View style={styles.chipsRow}>
            <View style={styles.chip}>
              <Text style={styles.chipText}>💬 {contact.total_messages}</Text>
            </View>
            <View style={[styles.chip, styles.chipUser]}>
              <Text style={[styles.chipText, { color: "#1D4ED8" }]}>
                👤 {contact.messages_user}
              </Text>
            </View>
            <View style={[styles.chip, styles.chipBot]}>
              <Text style={[styles.chipText, { color: "#92400E" }]}>
                🤖 {contact.messages_bot}
              </Text>
            </View>
            {contact.has_media_count > 0 ? (
              <View style={[styles.chip, styles.chipMedia]}>
                <Text style={[styles.chipText, { color: "#5B21B6" }]}>
                  🖼 {contact.has_media_count}
                </Text>
              </View>
            ) : null}
          </View>

          {contact.actions_recentes && contact.actions_recentes.length > 0 ? (
            <View style={styles.actionsRow}>
              {contact.actions_recentes.slice(0, 2).map((a) => (
                <View key={a} style={styles.actionTag}>
                  <Text style={styles.actionTagText}>⚡ {a}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        {/* Chevron */}
        <Text style={styles.chevron}>›</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ─── CONVERSATIONS SCREEN ─────────────────────────────────────────────────────
export default function ConversationsScreen({
  token,
  user,
  onSelectContact,
  onBack,
}: ConversationsScreenProps) {
  const insets = useSafeAreaInsets();

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [contactsLoading, setContactsLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [apiError, setApiError] = useState("");
  const [search, setSearch] = useState("");

  const scrollY = useRef(new Animated.Value(0)).current;
  const headerOp = scrollY.interpolate({
    inputRange: [0, 60],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  const authHeaders = useCallback(
    () => ({
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }),
    [token],
  );

  async function loadContacts(silent = false) {
    if (!silent) setContactsLoading(true);
    setApiError("");
    try {
      const res = await fetch(`${API_BASE}?action=contacts`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (data.success) setContacts(data.data || []);
      else setApiError(data.error || "Impossible de charger les conversations");
    } catch {
      setApiError("Erreur réseau. Vérifiez votre connexion.");
    } finally {
      setContactsLoading(false);
      setRefreshing(false);
    }
  }

  async function loadStats() {
    setStatsLoading(true);
    try {
      const res = await fetch(`${API_BASE}?action=stats`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (data.success) setStats(data.data);
    } catch {
    } finally {
      setStatsLoading(false);
    }
  }

  useEffect(() => {
    loadContacts();
    loadStats();
  }, [token]);

  const filtered = contacts.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.whatsapp_from.includes(q) ||
      (c.last_message || "").toLowerCase().includes(q)
    );
  });

  const total = stats?.total_messages || 1;
  const kpis = [
    {
      icon: "👥",
      label: "Contacts",
      value: stats?.total_contacts || 0,
      accent: G,
      pct: 100,
    },
    {
      icon: "💬",
      label: "Messages",
      value: stats?.total_messages || 0,
      accent: BLUE,
      pct: 100,
    },
    {
      icon: "👤",
      label: "Utilisateurs",
      value: stats?.messages_user || 0,
      accent: VIOLET,
      pct: Math.round(((stats?.messages_user || 0) / total) * 100),
    },
    {
      icon: "🤖",
      label: "Bot",
      value: stats?.messages_bot || 0,
      accent: AMBER,
      pct: Math.round(((stats?.messages_bot || 0) / total) * 100),
    },
  ];

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Sticky header apparaît au scroll */}
      <Animated.View style={[styles.stickyHeader, { opacity: headerOp }]}>
        <Text style={styles.stickyTitle}>Conversations</Text>
      </Animated.View>

      <Animated.ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 40 },
        ]}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true },
        )}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadContacts(true);
              loadStats();
            }}
            tintColor={G}
          />
        }
      >
        {/* Topbar */}
        <View style={styles.topbar}>
          <View style={{ flex: 1 }}>
            <Text style={styles.topbarTitle}>Conversations</Text>
            <Text style={styles.topbarSub}>
              {filtered.length + " contact" + (filtered.length > 1 ? "s" : "")}
            </Text>
          </View>
        </View>

        {/* Search */}
        <View style={styles.searchWrap}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Rechercher un numéro…"
            placeholderTextColor="rgba(74,101,128,0.4)"
            keyboardType="phone-pad"
          />
          {search.length > 0 ? (
            <TouchableOpacity
              onPress={() => setSearch("")}
              style={styles.searchClear}
            >
              <Text style={{ color: SLATE_2, fontSize: 13 }}>✕</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* KPI strip */}
        {!statsLoading ? (
          <View style={styles.kpiStrip}>
            {kpis.map((k, i) => (
              <KpiCard
                key={k.label}
                icon={k.icon}
                label={k.label}
                value={k.value}
                accent={k.accent}
                pct={k.pct}
                delay={i * 60}
              />
            ))}
          </View>
        ) : (
          <View style={styles.kpiStrip}>
            {[0, 1, 2, 3].map((i) => (
              <View key={i} style={[styles.kpi, styles.kpiSkeleton]} />
            ))}
          </View>
        )}

        {/* Error */}
        {!!apiError ? (
          <View style={styles.errBanner}>
            <Text style={styles.errText}>{"⚠️ " + apiError}</Text>
            <TouchableOpacity onPress={() => setApiError("")}>
              <Text style={styles.errClose}>✕</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Loading */}
        {contactsLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={G} />
            <Text style={styles.loadingText}>
              Chargement des conversations…
            </Text>
          </View>
        ) : filtered.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={{ fontSize: 42, marginBottom: 12 }}>
              {contacts.length === 0 ? "💬" : "🔍"}
            </Text>
            <Text style={styles.emptyTitle}>
              {contacts.length === 0 ? "Aucune conversation" : "Aucun résultat"}
            </Text>
            <Text style={styles.emptySub}>
              {contacts.length === 0
                ? "Les conversations WhatsApp apparaîtront ici dès que des clients vous écriront."
                : "Modifiez votre recherche."}
            </Text>
          </View>
        ) : (
          <View style={styles.listCard}>
            {filtered.map((c, i) => (
              <ContactRow
                key={c.whatsapp_from}
                contact={c}
                delay={i * 35}
                onPress={() => onSelectContact?.(c)}
              />
            ))}
          </View>
        )}
      </Animated.ScrollView>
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
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16 },

  stickyHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    backgroundColor: "rgba(244,249,246,.92)",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  stickyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: INK,
    textAlign: "center",
  },

  topbar: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 20,
    paddingHorizontal: 4,
  },
  topbarTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: INK,
    letterSpacing: -0.5,
  },
  topbarSub: { fontSize: 12, color: SLATE_2, marginTop: 2 },

  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: WHITE,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 50,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 16,
    gap: 8,
    ...SHADOW,
  },
  searchIcon: { fontSize: 14 },
  searchInput: { flex: 1, fontSize: 14, color: INK, paddingVertical: 0 },
  searchClear: { padding: 2 },

  kpiStrip: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
    flexWrap: "wrap",
  },
  kpi: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: WHITE,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    padding: 12,
    width: (SW - 32 - 8) / 2,
    overflow: "hidden",
    position: "relative",
    ...SHADOW,
  },
  kpiSkeleton: { height: 64, backgroundColor: "rgba(10,22,40,0.04)" },
  kpiIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  kpiVal: { fontSize: 20, fontWeight: "700", color: INK, letterSpacing: -0.3 },
  kpiLabel: { fontSize: 10.5, color: SLATE_2, marginTop: 1 },
  kpiBarTrack: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 2.5,
    backgroundColor: BORDER,
  },
  kpiBarFill: { height: "100%", borderRadius: 2 },

  errBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(239,68,68,.07)",
    borderWidth: 1,
    borderColor: "rgba(239,68,68,.18)",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    gap: 8,
  },
  errText: { flex: 1, fontSize: 13, color: "#7F1D1D" },
  errClose: { fontSize: 13, color: RED, fontWeight: "600" },

  loadingWrap: { paddingVertical: 60, alignItems: "center", gap: 12 },
  loadingText: { fontSize: 13, color: SLATE },

  emptyState: {
    paddingVertical: 60,
    alignItems: "center",
    paddingHorizontal: 24,
  },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: INK, marginBottom: 6 },
  emptySub: { fontSize: 13, color: SLATE, textAlign: "center", lineHeight: 20 },

  listCard: {
    backgroundColor: WHITE,
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER,
    ...SHADOW,
  },

  contactRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },

  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    position: "relative",
  },
  avatarText: { fontSize: 13, fontWeight: "700", color: WHITE },
  avatarDot: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: WHITE,
  },

  contactInfo: { flex: 1, minWidth: 0, gap: 4 },
  contactInfoTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  contactPhone: { fontSize: 13.5, fontWeight: "700", color: INK },
  contactTime: { fontSize: 10.5, color: SLATE_2, flexShrink: 0 },

  previewRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  roleDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    flexShrink: 0,
    marginTop: 1,
  },
  previewText: { fontSize: 12, color: SLATE, flex: 1 },

  chipsRow: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  chip: {
    borderRadius: 50,
    paddingHorizontal: 7,
    paddingVertical: 2,
    backgroundColor: "rgba(10,22,40,.06)",
  },
  chipUser: { backgroundColor: "rgba(59,130,246,.1)" },
  chipBot: { backgroundColor: "rgba(245,158,11,.1)" },
  chipMedia: { backgroundColor: "rgba(139,92,246,.1)" },
  chipText: { fontSize: 10, fontWeight: "600", color: SLATE },

  actionsRow: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  actionTag: {
    backgroundColor: "rgba(0,193,106,.08)",
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderWidth: 1,
    borderColor: "rgba(0,193,106,.2)",
  },
  actionTagText: { fontSize: 10, fontWeight: "600", color: G_DEEP },

  chevron: { fontSize: 20, color: SLATE_2, alignSelf: "center", marginLeft: 2 },
});
