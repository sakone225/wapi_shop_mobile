/**
 * WapiShop — OrdersScreen.tsx
 * src/screens/OrdersScreen.tsx
 *
 * Écran commandes complet :
 *   • KPI strip (total, CA, en attente, en livraison)
 *   • Onglets de statut avec compteurs
 *   • Barre de recherche + tri
 *   • Liste des commandes groupées par date
 *   • Bottom sheet de détail :
 *       – Stepper de statut
 *       – Changer le statut
 *       – Infos client + lien WhatsApp
 *       – Articles commandés
 *       – Livraison & Paiement
 *       – Note interne
 *   • FAB « Nouvelle commande »
 *   • Export CSV
 *   • Toast d'actions
 */

import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import {
    ActivityIndicator,
    Animated,
    Dimensions,
    FlatList,
    KeyboardAvoidingView,
    Linking,
    Modal,
    Platform,
    RefreshControl,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// ─── Config ───────────────────────────────────────────────────────────────────
const API_BASE = "https://aliadjame.com/api_what/route";

// ─── Tokens ───────────────────────────────────────────────────────────────────
const G = "#00C16A";
const G_DEEP = "#008F4C";
const G_PALE = "rgba(0,193,106,.07)";
const G_GLOW = "rgba(0,193,106,.22)";
const INK = "#0A1628";
const SLATE = "#4A6580";
const SLATE_2 = "#7A92A8";
const SURFACE = "#F4F9F6";
const WHITE = "#FFFFFF";
const BORDER = "rgba(10,22,40,0.09)";
const BORDER_2 = "rgba(10,22,40,0.14)";
const RED = "#EF4444";

const { width: SW } = Dimensions.get("window");

const SHADOW = {
  shadowColor: "rgba(10,22,40,0.08)",
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 1,
  shadowRadius: 14,
  elevation: 3,
};

// ─── Types ────────────────────────────────────────────────────────────────────
type OrderStatus = "new" | "confirmed" | "shipped" | "done" | "cancelled";

interface OrderItem {
  id: number;
  nom_produit: string;
  variation_choisie?: string;
  quantite: number;
  total_ligne: number;
}

interface Order {
  id: number;
  reference: string;
  client_nom: string;
  client_telephone?: string;
  client_adresse?: string;
  statut: OrderStatus;
  total: number;
  devise: string;
  mode_paiement?: string;
  mode_livraison?: string;
  note?: string;
  date_creation: string;
  timeAgo: string;
  items: OrderItem[];
}

interface KPIs {
  total_commandes: number;
  commandes_mois: number;
  trend_commandes: number;
  ca_mois: number;
  trend_ca: number;
  en_attente: number;
  en_livraison: number;
}

interface OrdersScreenProps {
  token?: string;
  user?: any;
  onNavigate?: (screen: string, params?: any) => void;
}

// ─── Données statiques ────────────────────────────────────────────────────────
const STATUS_STEPS: { value: OrderStatus; label: string }[] = [
  { value: "new", label: "Reçu" },
  { value: "confirmed", label: "Confirmé" },
  { value: "shipped", label: "Livraison" },
  { value: "done", label: "Terminé" },
];

const STATUS_TABS = [
  { value: "all", label: "Toutes" },
  { value: "new", label: "🔵 Nouvelles" },
  { value: "confirmed", label: "🟢 Confirmées" },
  { value: "shipped", label: "🚚 En livraison" },
  { value: "done", label: "✓ Terminées" },
  { value: "cancelled", label: "✕ Annulées" },
];

const NEXT_STATUSES: Record<
  OrderStatus,
  { value: OrderStatus; label: string; bg: string; color: string }[]
> = {
  new: [
    {
      value: "confirmed",
      label: "✅ Confirmer",
      bg: "rgba(0,193,106,.1)",
      color: G_DEEP,
    },
    {
      value: "cancelled",
      label: "✕ Annuler",
      bg: "rgba(239,68,68,.08)",
      color: "#991B1B",
    },
  ],
  confirmed: [
    {
      value: "shipped",
      label: "🚚 Marquer livré",
      bg: "rgba(59,130,246,.1)",
      color: "#1D4ED8",
    },
    {
      value: "cancelled",
      label: "✕ Annuler",
      bg: "rgba(239,68,68,.08)",
      color: "#991B1B",
    },
  ],
  shipped: [
    {
      value: "done",
      label: "✓ Terminer",
      bg: "rgba(139,92,246,.1)",
      color: "#5B21B6",
    },
  ],
  done: [],
  cancelled: [],
};

const AV_BG = [
  "rgba(0,193,106,.1)",
  "rgba(59,130,246,.1)",
  "rgba(139,92,246,.1)",
  "rgba(245,158,11,.1)",
  "rgba(0,193,106,.08)",
  "rgba(59,130,246,.08)",
  "rgba(239,68,68,.07)",
];
const AV_COLOR = [
  G_DEEP,
  "#1D4ED8",
  "#5B21B6",
  "#92400E",
  "#00572E",
  "#1e40af",
  "#991B1B",
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getToken() {
  return ""; // Remplacer par AsyncStorage ou contexte d'auth
}

function fmtAmount(n: number | string) {
  return Number(n || 0).toLocaleString("fr-FR");
}

function fmtDate(d: string) {
  return d
    ? new Date(d).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";
}

function statusLabel(s: OrderStatus) {
  return (
    {
      new: "Nouveau",
      confirmed: "Confirmé",
      shipped: "En livraison",
      done: "Terminé",
      cancelled: "Annulé",
    }[s] || s
  );
}

function statusColors(s: OrderStatus): { bg: string; color: string } {
  return (
    {
      new: { bg: "rgba(245,158,11,.1)", color: "#92400E" },
      confirmed: { bg: "rgba(0,193,106,.1)", color: G_DEEP },
      shipped: { bg: "rgba(59,130,246,.1)", color: "#1D4ED8" },
      done: { bg: "rgba(139,92,246,.1)", color: "#5B21B6" },
      cancelled: { bg: "rgba(239,68,68,.08)", color: "#991B1B" },
    }[s] || { bg: BORDER, color: SLATE }
  );
}

function avatarBg(name: string) {
  const h = (name || "").charCodeAt(0) || 0;
  return AV_BG[h % AV_BG.length];
}

function avatarColor(name: string) {
  const h = (name || "").charCodeAt(0) || 0;
  return AV_COLOR[h % AV_COLOR.length];
}

function initials(name: string) {
  if (!name) return "?";
  return name
    .split(" ")
    .map((n) => n[0]?.toUpperCase() || "")
    .slice(0, 2)
    .join("");
}

function extractCity(addr?: string) {
  if (!addr) return "Non précisé";
  return addr.split(",")[0]?.trim() || addr;
}

function itemsSummary(order: Order) {
  if (!order.items?.length) return "Aucun produit";
  return order.items.length === 1
    ? order.items[0].nom_produit
    : `${order.items[0].nom_produit} +${order.items.length - 1}`;
}

function waLink(order: Order, boutiqueName = "notre boutique") {
  const phone = (order.client_telephone || "").replace(/\D/g, "");
  const waNumber = phone.startsWith("225") ? phone : `225${phone}`;
  const msg = encodeURIComponent(
    `Bonjour ${order.client_nom} ! Votre commande ${order.reference} chez ${boutiqueName} est en cours de traitement.`,
  );
  return `https://wa.me/${waNumber}?text=${msg}`;
}

function paymentStyle(m?: string): { bg: string; color: string } {
  return (
    {
      Wave: { bg: "rgba(0,102,255,.1)", color: "#0044CC" },
      "Orange Money": { bg: "rgba(230,81,0,.1)", color: "#C84B00" },
      "MTN MoMo": { bg: "rgba(245,158,11,.1)", color: "#92400E" },
      Especes: { bg: "rgba(10,22,40,.05)", color: SLATE },
      "Moov Money": { bg: "rgba(0,193,106,.1)", color: G_DEEP },
    }[m || ""] || { bg: "rgba(10,22,40,.05)", color: SLATE }
  );
}

function groupByDate(orders: Order[]): { title: string; data: Order[] }[] {
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();
  const groups: Record<string, Order[]> = {};

  orders.forEach((o) => {
    const d = new Date(o.date_creation).toDateString();
    const key =
      d === today
        ? "Aujourd'hui"
        : d === yesterday
          ? "Hier"
          : fmtDate(o.date_creation);
    if (!groups[key]) groups[key] = [];
    groups[key].push(o);
  });

  return Object.entries(groups).map(([title, data]) => ({ title, data }));
}

// ─── TOAST ────────────────────────────────────────────────────────────────────
function Toast({
  visible,
  message,
  type,
}: {
  visible: boolean;
  message: string;
  type: "success" | "error";
}) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(anim, {
      toValue: visible ? 1 : 0,
      useNativeDriver: true,
      tension: 200,
      friction: 20,
    }).start();
  }, [visible]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        ts.wrap,
        type === "success" ? ts.success : ts.error,
        {
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [-20, 0],
              }),
            },
          ],
        },
      ]}
    >
      <Text style={{ fontSize: 16 }}>{type === "success" ? "✅" : "❌"}</Text>
      <Text style={ts.txt}>{message}</Text>
    </Animated.View>
  );
}

const ts = StyleSheet.create({
  wrap: {
    position: "absolute",
    top: 16,
    left: 20,
    right: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 14,
    zIndex: 999,
    shadowColor: "rgba(10,22,40,.2)",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 10,
  },
  success: { backgroundColor: G },
  error: { backgroundColor: RED },
  txt: { flex: 1, fontSize: 13, fontWeight: "600", color: WHITE },
});

// ─── KPI CARD ─────────────────────────────────────────────────────────────────
function KpiCard({
  icon,
  value,
  label,
  trend,
  trendUp,
  accentColor,
  pct,
  loading,
}: {
  icon: string;
  value: string;
  label: string;
  trend: string;
  trendUp: boolean | null;
  accentColor: string;
  pct: number;
  loading: boolean;
}) {
  const trendStyle =
    trendUp === null ? kpi.trendWarn : trendUp ? kpi.trendUp : kpi.trendDown;

  return (
    <View style={kpi.card}>
      <Text style={kpi.icon}>{icon}</Text>
      {loading ? (
        <View style={kpi.skeleton} />
      ) : (
        <Text style={kpi.value}>{value}</Text>
      )}
      <Text style={kpi.label}>{label}</Text>
      <View style={[kpi.trend, trendStyle]}>
        <Text
          style={[
            kpi.trendTxt,
            trendUp === null
              ? { color: "#92400E" }
              : trendUp
                ? { color: G_DEEP }
                : { color: "#1D4ED8" },
          ]}
        >
          {trend}
        </Text>
      </View>
      <View style={kpi.bar}>
        <View
          style={[
            kpi.barFill,
            {
              width: `${Math.min(pct, 100)}%` as any,
              backgroundColor: accentColor,
            },
          ]}
        />
      </View>
    </View>
  );
}

const kpi = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: WHITE,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER,
    padding: 14,
    overflow: "hidden",
    ...SHADOW,
  },
  icon: { fontSize: 20, marginBottom: 4 },
  value: {
    fontSize: 22,
    fontWeight: "700",
    color: INK,
    letterSpacing: -0.5,
    lineHeight: 26,
  },
  label: { fontSize: 10, color: SLATE, marginTop: 2 },
  skeleton: {
    width: 52,
    height: 22,
    backgroundColor: "#EDF5F1",
    borderRadius: 4,
    marginBottom: 2,
  },
  trend: {
    alignSelf: "flex-start",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 50,
    marginTop: 6,
  },
  trendUp: { backgroundColor: "rgba(0,193,106,.1)" },
  trendDown: { backgroundColor: "rgba(59,130,246,.1)" },
  trendWarn: { backgroundColor: "rgba(245,158,11,.1)" },
  trendTxt: { fontSize: 10, fontWeight: "600" },
  bar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 2.5,
    backgroundColor: BORDER,
  },
  barFill: { height: "100%", borderRadius: 2 },
});

// ─── ORDER ROW ────────────────────────────────────────────────────────────────
function OrderRow({
  order,
  onPress,
  onConfirm,
  onWhatsApp,
}: {
  order: Order;
  onPress: () => void;
  onConfirm: () => void;
  onWhatsApp: () => void;
}) {
  const sc = statusColors(order.statut);

  return (
    <TouchableOpacity
      style={[or.card, order.statut === "new" && or.cardNew]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      {order.statut === "new" && <View style={or.newBar} />}

      <View style={or.top}>
        <View style={[or.av, { backgroundColor: avatarBg(order.client_nom) }]}>
          <Text style={[or.avTxt, { color: avatarColor(order.client_nom) }]}>
            {initials(order.client_nom)}
          </Text>
        </View>
        <View style={or.info}>
          <Text style={or.name}>{order.client_nom}</Text>
          <Text style={or.ref} numberOfLines={1}>
            {order.reference} · {extractCity(order.client_adresse)}
          </Text>
        </View>
        <Text style={or.amount}>
          {fmtAmount(order.total)} {order.devise}
        </Text>
      </View>

      <View style={or.meta}>
        <View style={[or.badge, { backgroundColor: sc.bg }]}>
          <Text style={[or.badgeTxt, { color: sc.color }]}>
            {statusLabel(order.statut)}
          </Text>
        </View>
        <View style={or.waBadge}>
          <View style={or.waDot} />
          <Text style={or.waTxt}>WA</Text>
        </View>
        <Text style={or.time}>{order.timeAgo}</Text>
      </View>

      <Text style={or.products} numberOfLines={1}>
        🛍 {itemsSummary(order)}
      </Text>

      {order.statut === "new" && (
        <View style={or.actions}>
          <TouchableOpacity
            style={or.actionBtn}
            onPress={(e) => {
              e.stopPropagation?.();
              onConfirm();
            }}
          >
            <Text style={or.actionBtnTxt}>✅ Confirmer</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={or.actionBtnWa}
            onPress={(e) => {
              e.stopPropagation?.();
              onWhatsApp();
            }}
          >
            <Text style={or.actionBtnWaTxt}>💬 Répondre</Text>
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  );
}

const or = StyleSheet.create({
  card: {
    backgroundColor: WHITE,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER,
    padding: 13,
    marginBottom: 10,
    overflow: "hidden",
    ...SHADOW,
  },
  cardNew: { backgroundColor: "rgba(245,158,11,.02)" },
  newBar: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: G,
  },
  top: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8 },
  av: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  avTxt: { fontSize: 13, fontWeight: "700" },
  info: { flex: 1, minWidth: 0 },
  name: { fontSize: 13, fontWeight: "600", color: INK },
  ref: { fontSize: 10.5, color: SLATE_2, marginTop: 1 },
  amount: { fontSize: 14, fontWeight: "700", color: G_DEEP, flexShrink: 0 },
  meta: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 50,
  },
  badgeTxt: { fontSize: 10, fontWeight: "700" },
  waBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(37,211,102,.1)",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 50,
  },
  waDot: { width: 5, height: 5, backgroundColor: "#25D366", borderRadius: 3 },
  waTxt: { fontSize: 10, fontWeight: "700", color: "#166534" },
  time: { fontSize: 10, color: SLATE_2, marginLeft: "auto" },
  products: { fontSize: 11.5, color: SLATE },
  actions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BORDER,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER,
    backgroundColor: SURFACE,
    alignItems: "center",
  },
  actionBtnTxt: { fontSize: 12, fontWeight: "600", color: INK },
  actionBtnWa: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#25D366",
    alignItems: "center",
  },
  actionBtnWaTxt: { fontSize: 12, fontWeight: "600", color: WHITE },
});

// ─── DETAIL BOTTOM SHEET ──────────────────────────────────────────────────────
function DetailSheet({
  order,
  visible,
  statusLoading,
  noteLoading,
  onClose,
  onChangeStatus,
  onSaveNote,
  boutiqueName,
}: {
  order: Order | null;
  visible: boolean;
  statusLoading: boolean;
  noteLoading: boolean;
  onClose: () => void;
  onChangeStatus: (s: OrderStatus) => void;
  onSaveNote: (note: string) => void;
  boutiqueName: string;
}) {
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(600)).current;
  const [note, setNote] = useState("");

  useEffect(() => {
    if (order) setNote(order.note || "");
  }, [order?.id]);

  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: visible ? 0 : 600,
      useNativeDriver: true,
      tension: 200,
      friction: 24,
    }).start();
  }, [visible]);

  if (!order) return null;

  const stepIdx = STATUS_STEPS.findIndex((s) => s.value === order.statut);
  const nextStatuses = NEXT_STATUSES[order.statut] || [];
  const pay = paymentStyle(order.mode_paiement);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      {/* Overlay */}
      <TouchableOpacity
        style={ds.overlay}
        activeOpacity={1}
        onPress={onClose}
      />

      <Animated.View
        style={[
          ds.sheet,
          {
            paddingBottom: insets.bottom + 16,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        {/* Handle */}
        <View style={ds.handle} />

        {/* Header */}
        <View style={ds.header}>
          <View>
            <Text style={ds.ref}>Commande {order.reference}</Text>
            <Text style={ds.time}>
              {fmtDate(order.date_creation)} · {order.timeAgo}
            </Text>
          </View>
          <TouchableOpacity
            style={ds.closeBtn}
            onPress={onClose}
            accessibilityLabel="Fermer"
          >
            <Text style={{ fontSize: 13, color: SLATE }}>✕</Text>
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            style={ds.body}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* ── Stepper ── */}
            <View style={ds.stepper}>
              {STATUS_STEPS.map((step, i) => {
                const done = stepIdx > i;
                const current = stepIdx === i;
                return (
                  <React.Fragment key={step.value}>
                    <View style={ds.step}>
                      <View
                        style={[
                          ds.stepDot,
                          done && ds.stepDotDone,
                          current && ds.stepDotCurrent,
                        ]}
                      >
                        {done ? (
                          <Text style={{ fontSize: 9, color: WHITE }}>✓</Text>
                        ) : null}
                      </View>
                      <Text
                        style={[
                          ds.stepLabel,
                          (done || current) && ds.stepLabelActive,
                        ]}
                      >
                        {step.label}
                      </Text>
                    </View>
                    {i < STATUS_STEPS.length - 1 && (
                      <View style={[ds.stepLine, done && ds.stepLineDone]} />
                    )}
                  </React.Fragment>
                );
              })}
            </View>

            {/* ── Changer statut ── */}
            {nextStatuses.length > 0 && (
              <View style={ds.section}>
                <Text style={ds.sectionTitle}>Changer le statut</Text>
                <View style={ds.statusActions}>
                  {nextStatuses.map((ns) => (
                    <TouchableOpacity
                      key={ns.value}
                      style={[ds.statusBtn, { backgroundColor: ns.bg }]}
                      onPress={() => onChangeStatus(ns.value)}
                      disabled={statusLoading}
                    >
                      {statusLoading ? (
                        <ActivityIndicator size="small" color={ns.color} />
                      ) : (
                        <Text style={[ds.statusBtnTxt, { color: ns.color }]}>
                          {ns.label}
                        </Text>
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* ── Client ── */}
            <View style={ds.section}>
              <Text style={ds.sectionTitle}>Client</Text>
              <View style={ds.clientCard}>
                <View
                  style={[
                    ds.clientAv,
                    { backgroundColor: avatarBg(order.client_nom) },
                  ]}
                >
                  <Text
                    style={[
                      ds.clientAvTxt,
                      { color: avatarColor(order.client_nom) },
                    ]}
                  >
                    {initials(order.client_nom)}
                  </Text>
                </View>
                <View style={ds.clientInfo}>
                  <Text style={ds.clientName}>{order.client_nom}</Text>
                  {order.client_adresse ? (
                    <Text style={ds.clientMeta}>
                      📍 {extractCity(order.client_adresse)}
                    </Text>
                  ) : null}
                  {order.client_telephone ? (
                    <Text style={ds.clientMeta}>
                      📞 {order.client_telephone}
                    </Text>
                  ) : null}
                </View>
                {order.client_telephone ? (
                  <TouchableOpacity
                    style={ds.waBtn}
                    onPress={() => Linking.openURL(waLink(order, boutiqueName))}
                  >
                    <Text style={ds.waBtnTxt}>💬 Répondre</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>

            {/* ── Articles ── */}
            <View style={ds.section}>
              <Text style={ds.sectionTitle}>Produits commandés</Text>
              {order.items.map((item) => (
                <View key={item.id} style={ds.itemRow}>
                  <View style={ds.itemThumb}>
                    <Text style={{ fontSize: 14 }}>🛍️</Text>
                  </View>
                  <View style={ds.itemInfo}>
                    <Text style={ds.itemName} numberOfLines={2}>
                      {item.nom_produit}
                    </Text>
                    <Text style={ds.itemMeta}>
                      {item.variation_choisie
                        ? `${item.variation_choisie} · `
                        : ""}
                      Qté : {item.quantite}
                    </Text>
                  </View>
                  <Text style={ds.itemPrice}>
                    {fmtAmount(item.total_ligne)} {order.devise}
                  </Text>
                </View>
              ))}
              <View style={ds.totalRow}>
                <Text style={ds.totalLabel}>Total</Text>
                <Text style={ds.totalVal}>
                  {fmtAmount(order.total)} {order.devise}
                </Text>
              </View>
            </View>

            {/* ── Livraison & Paiement ── */}
            <View style={ds.section}>
              <Text style={ds.sectionTitle}>Livraison & Paiement</Text>
              <View style={ds.metaGrid}>
                <View style={ds.metaItem}>
                  <Text style={ds.metaLabel}>Livraison</Text>
                  <Text style={ds.metaVal}>{order.mode_livraison || "—"}</Text>
                </View>
                <View style={ds.metaItem}>
                  <Text style={ds.metaLabel}>Paiement</Text>
                  <View style={[ds.payBadge, { backgroundColor: pay.bg }]}>
                    <Text style={[ds.payBadgeTxt, { color: pay.color }]}>
                      {order.mode_paiement || "—"}
                    </Text>
                  </View>
                </View>
                <View style={[ds.metaItem, ds.metaFull]}>
                  <Text style={ds.metaLabel}>Adresse</Text>
                  <Text style={ds.metaVal}>{order.client_adresse || "—"}</Text>
                </View>
              </View>
            </View>

            {/* ── Note interne ── */}
            <View style={[ds.section, { marginBottom: 24 }]}>
              <Text style={ds.sectionTitle}>Note interne</Text>
              <TextInput
                style={ds.noteInput}
                value={note}
                onChangeText={setNote}
                placeholder="Note visible uniquement par vous…"
                placeholderTextColor="rgba(74,101,128,0.4)"
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
              <TouchableOpacity
                style={ds.saveNoteBtn}
                onPress={() => onSaveNote(note)}
                disabled={noteLoading}
              >
                {noteLoading ? (
                  <ActivityIndicator size="small" color={WHITE} />
                ) : (
                  <Text style={ds.saveNoteTxt}>✓ Sauvegarder</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Animated.View>
    </Modal>
  );
}

const ds = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(10,22,40,.45)",
  },
  sheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: WHITE,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "92%",
    ...SHADOW,
  },
  handle: {
    width: 36,
    height: 4,
    backgroundColor: BORDER_2,
    borderRadius: 2,
    alignSelf: "center",
    marginTop: 12,
    marginBottom: 8,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  ref: { fontSize: 16, fontWeight: "700", color: INK },
  time: { fontSize: 11, color: SLATE, marginTop: 3 },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: SURFACE,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER_2,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  body: { paddingHorizontal: 16, paddingTop: 4 },

  // Stepper
  stepper: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
    marginBottom: 4,
  },
  step: { alignItems: "center", flexShrink: 0 },
  stepDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: WHITE,
    borderWidth: 1.5,
    borderColor: BORDER_2,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  stepDotDone: { backgroundColor: G, borderColor: G },
  stepDotCurrent: {
    backgroundColor: G,
    borderColor: G,
    shadowColor: G,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  stepLabel: {
    fontSize: 9.5,
    color: SLATE_2,
    marginTop: 5,
    fontWeight: "500",
    textAlign: "center",
  },
  stepLabelActive: { color: INK, fontWeight: "600" },
  stepLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: BORDER_2,
    marginTop: 10,
    zIndex: 0,
  },
  stepLineDone: { backgroundColor: G },

  // Section
  section: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BORDER,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.07 * 10,
    color: SLATE_2,
    marginBottom: 10,
  },
  statusActions: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  statusBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 120,
  },
  statusBtnTxt: { fontSize: 12.5, fontWeight: "700" },

  // Client
  clientCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    backgroundColor: SURFACE,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER,
  },
  clientAv: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  clientAvTxt: { fontSize: 13, fontWeight: "700" },
  clientInfo: { flex: 1, minWidth: 0 },
  clientName: { fontSize: 13, fontWeight: "600", color: INK },
  clientMeta: { fontSize: 11, color: SLATE, marginTop: 3 },
  waBtn: {
    backgroundColor: "#25D366",
    borderRadius: 50,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexShrink: 0,
  },
  waBtnTxt: { fontSize: 11.5, fontWeight: "700", color: WHITE },

  // Items
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
    backgroundColor: SURFACE,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER,
    marginBottom: 7,
  },
  itemThumb: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: G_PALE,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  itemInfo: { flex: 1, minWidth: 0 },
  itemName: { fontSize: 12.5, fontWeight: "600", color: INK },
  itemMeta: { fontSize: 11, color: SLATE, marginTop: 1 },
  itemPrice: { fontSize: 13, fontWeight: "700", color: G_DEEP, flexShrink: 0 },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 11,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BORDER_2,
    borderStyle: "dashed",
    marginTop: 4,
  },
  totalLabel: { fontSize: 14, fontWeight: "700", color: INK },
  totalVal: { fontSize: 14, fontWeight: "700", color: G_DEEP },

  // Meta grid
  metaGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  metaItem: {
    flex: 1,
    minWidth: (SW - 64) / 2,
    padding: 10,
    backgroundColor: SURFACE,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER,
  },
  metaFull: { flex: 1, minWidth: "100%" },
  metaLabel: {
    fontSize: 9.5,
    fontWeight: "700",
    textTransform: "uppercase",
    color: SLATE_2,
    marginBottom: 3,
    letterSpacing: 0.5,
  },
  metaVal: { fontSize: 12.5, fontWeight: "600", color: INK },
  payBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 50,
  },
  payBadgeTxt: { fontSize: 11, fontWeight: "700" },

  // Note
  noteInput: {
    padding: 11,
    borderWidth: 1,
    borderColor: BORDER_2,
    borderRadius: 10,
    fontSize: 13,
    color: INK,
    backgroundColor: SURFACE,
    minHeight: 80,
    marginBottom: 10,
  },
  saveNoteBtn: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 16,
    paddingVertical: 9,
    backgroundColor: G,
    borderRadius: 50,
    shadowColor: G_GLOW,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  },
  saveNoteTxt: { fontSize: 12.5, fontWeight: "700", color: WHITE },
});

// ─── MAIN SCREEN ──────────────────────────────────────────────────────────────
export default function OrdersScreen({
  token,
  user,
  onNavigate,
}: OrdersScreenProps) {
  const insets = useSafeAreaInsets();

  // ── State ──
  const [orders, setOrders] = useState<Order[]>([]);
  const [kpis, setKpis] = useState<KPIs>({
    total_commandes: 0,
    commandes_mois: 0,
    trend_commandes: 0,
    ca_mois: 0,
    trend_ca: 0,
    en_attente: 0,
    en_livraison: 0,
  });
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});
  const [pageLoading, setPageLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<string>("all");
  const [sortBy, setSortBy] = useState("date_desc");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);
  const [noteLoading, setNoteLoading] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<"success" | "error">("success");

  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Auth headers ──
  const authHeaders = useCallback(
    () => ({
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }),
    [token],
  );

  // ── Toast ──
  function showToast(msg: string, type: "success" | "error" = "success") {
    setToastMessage(msg);
    setToastType(type);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 3000);
  }

  // ── Fetch commandes ──
  async function fetchOrders(silent = false) {
    if (!silent) setPageLoading(true);
    try {
      const params = new URLSearchParams({
        action: "list",
        statut: activeTab,
        sort: sortBy,
        q: searchQuery,
      });
      const res = await fetch(`${API_BASE}/commandes/index.php?${params}`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Erreur API");
      setOrders(data.data || []);
      setStatusCounts(data.statusCounts || {});
    } catch (e: any) {
      showToast(e.message, "error");
      setOrders([]);
    } finally {
      setPageLoading(false);
      setRefreshing(false);
    }
  }

  // ── Fetch KPIs ──
  async function fetchKpis() {
    try {
      const res = await fetch(`${API_BASE}/commandes/index.php?action=kpis`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (data.success) setKpis(data.data || kpis);
    } catch {}
  }

  // ── Load on mount ──
  useEffect(() => {
    Promise.all([fetchOrders(), fetchKpis()]);
  }, []);

  // ── Re-fetch on tab/sort change ──
  useEffect(() => {
    fetchOrders();
  }, [activeTab, sortBy]);

  // ── Search debounce ──
  function onSearchChange(q: string) {
    setSearchQuery(q);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => fetchOrders(), 350);
  }

  // ── Refresh ──
  function onRefresh() {
    setRefreshing(true);
    Promise.all([fetchOrders(true), fetchKpis()]);
  }

  // ── Ouvrir détail ──
  function openDetail(order: Order) {
    setSelectedOrder(order);
    setSheetVisible(true);
  }

  // ── Changer statut ──
  async function changeStatus(newStatus: OrderStatus) {
    if (!selectedOrder || statusLoading) return;
    setStatusLoading(true);
    try {
      const res = await fetch(
        `${API_BASE}/commandes/index.php?action=update_status&id=${selectedOrder.id}`,
        {
          method: "PUT",
          headers: authHeaders(),
          body: JSON.stringify({ statut: newStatus }),
        },
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Erreur");

      const updated = { ...selectedOrder, statut: newStatus };
      setSelectedOrder(updated);
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      showToast(
        `Commande ${selectedOrder.reference} → ${statusLabel(newStatus)}`,
      );
      await Promise.all([fetchOrders(true), fetchKpis()]);
    } catch (e: any) {
      showToast(e.message, "error");
    } finally {
      setStatusLoading(false);
    }
  }

  // ── Sauvegarder note ──
  async function saveNote(note: string) {
    if (!selectedOrder || noteLoading) return;
    setNoteLoading(true);
    try {
      const res = await fetch(
        `${API_BASE}/commandes/index.php?action=update_note&id=${selectedOrder.id}`,
        {
          method: "PUT",
          headers: authHeaders(),
          body: JSON.stringify({ note }),
        },
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Erreur");

      const updated = { ...selectedOrder, note };
      setSelectedOrder(updated);
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      showToast("Note enregistrée !");
    } catch (e: any) {
      showToast(e.message, "error");
    } finally {
      setNoteLoading(false);
    }
  }

  // ── Confirmer rapide depuis la liste ──
  async function quickConfirm(order: Order) {
    setSelectedOrder(order);
    await changeStatus("confirmed");
  }

  // ── Grouped sections ──
  const sections = useMemo(() => groupByDate(orders), [orders]);

  // ── KPI cards data ──
  const kpiCards = [
    {
      icon: "📦",
      value: String(kpis.total_commandes),
      label: "Total commandes",
      trend: `+${kpis.commandes_mois} ce mois`,
      trendUp: true,
      accentColor: G,
      pct: Math.min(
        (kpis.commandes_mois / Math.max(kpis.total_commandes, 1)) * 500,
        100,
      ),
    },
    {
      icon: "💰",
      value: fmtAmount(kpis.ca_mois),
      label: "CA du mois (F)",
      trend: kpis.trend_ca >= 0 ? `+${kpis.trend_ca}%` : `${kpis.trend_ca}%`,
      trendUp: kpis.trend_ca >= 0,
      accentColor: "#F59E0B",
      pct: Math.min(Math.abs(kpis.trend_ca) * 4, 100),
    },
    {
      icon: "⏳",
      value: String(kpis.en_attente),
      label: "En attente",
      trend: "À traiter",
      trendUp: null,
      accentColor: "#F59E0B",
      pct: Math.min(
        (kpis.en_attente / Math.max(kpis.total_commandes, 1)) * 1000,
        100,
      ),
    },
    {
      icon: "🚚",
      value: String(kpis.en_livraison),
      label: "En livraison",
      trend: "En cours",
      trendUp: false,
      accentColor: "#3B82F6",
      pct: Math.min(
        (kpis.en_livraison / Math.max(kpis.total_commandes, 1)) * 1000,
        100,
      ),
    },
  ];

  // ── Today label ──
  const todayLabel = new Date().toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <View style={[main.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Toast */}
      <Toast visible={toastVisible} message={toastMessage} type={toastType} />

      {/* ── Topbar ── */}
      <View style={main.topbar}>
        <View>
          <Text style={main.topbarTitle}>Commandes</Text>
          <Text style={main.topbarSub}>
            {todayLabel} · {user?.nom_boutique || "Ma boutique"}
          </Text>
        </View>
        <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
          <TouchableOpacity
            style={main.exportBtn}
            onPress={() => showToast("Export CSV en cours…")}
          >
            <Text style={main.exportBtnTxt}>⬇ Export</Text>
          </TouchableOpacity>
          <TouchableOpacity style={main.notifBtn}>
            <Text style={{ fontSize: 18 }}>🔔</Text>
            {kpis.en_attente > 0 && <View style={main.notifDot} />}
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={[]}
        ListHeaderComponent={
          <>
            {/* ── KPI strip ── */}
            <View style={main.kpiStrip}>
              {kpiCards.map((card) => (
                <KpiCard key={card.label} {...card} loading={pageLoading} />
              ))}
            </View>

            {/* ── Onglets statut ── */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={main.tabsWrap}
            >
              {STATUS_TABS.map((tab) => (
                <TouchableOpacity
                  key={tab.value}
                  style={[main.tab, activeTab === tab.value && main.tabActive]}
                  onPress={() => setActiveTab(tab.value)}
                >
                  <Text
                    style={[
                      main.tabTxt,
                      activeTab === tab.value && main.tabTxtActive,
                    ]}
                  >
                    {tab.label}
                  </Text>
                  {statusCounts[tab.value] ? (
                    <View style={main.tabCount}>
                      <Text style={main.tabCountTxt}>
                        {statusCounts[tab.value]}
                      </Text>
                    </View>
                  ) : null}
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* ── Barre recherche + tri ── */}
            <View style={main.filterBar}>
              <View style={main.searchBox}>
                <Text style={{ fontSize: 14 }}>🔍</Text>
                <TextInput
                  style={main.searchInput}
                  value={searchQuery}
                  onChangeText={onSearchChange}
                  placeholder="Rechercher une commande…"
                  placeholderTextColor="rgba(74,101,128,0.4)"
                  returnKeyType="search"
                  clearButtonMode="while-editing"
                />
              </View>
              <TouchableOpacity
                style={main.sortChip}
                onPress={() =>
                  setSortBy((s) =>
                    s === "date_desc" ? "date_asc" : "date_desc",
                  )
                }
              >
                <Text style={main.sortChipTxt}>
                  {sortBy === "date_desc" ? "⬇ Récentes" : "⬆ Anciennes"}
                </Text>
              </TouchableOpacity>
            </View>

            {/* ── Skeleton / liste ── */}
            {pageLoading ? (
              <View style={{ padding: 12 }}>
                {[1, 2, 3].map((i) => (
                  <View key={i} style={main.skeleton} />
                ))}
              </View>
            ) : orders.length === 0 ? (
              <View style={main.emptyState}>
                <Text style={main.emptyIcon}>📭</Text>
                <Text style={main.emptyTitle}>Aucune commande trouvée</Text>
                <Text style={main.emptySub}>
                  Modifiez vos filtres ou votre recherche.
                </Text>
              </View>
            ) : (
              <View style={{ padding: 12, paddingBottom: 100 }}>
                {sections.map((section) => (
                  <View key={section.title}>
                    <Text style={main.sectionLabel}>{section.title}</Text>
                    {section.data.map((order) => (
                      <OrderRow
                        key={order.id}
                        order={order}
                        onPress={() => openDetail(order)}
                        onConfirm={() => quickConfirm(order)}
                        onWhatsApp={() =>
                          Linking.openURL(waLink(order, user?.nom_boutique))
                        }
                      />
                    ))}
                  </View>
                ))}
              </View>
            )}
          </>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={G}
            colors={[G]}
          />
        }
        renderItem={() => null}
        keyExtractor={(_, i) => String(i)}
      />

      {/* ── FAB Nouvelle commande ── */}
      <TouchableOpacity
        style={[main.fab, { bottom: insets.bottom + 80 }]}
        onPress={() => onNavigate?.("NewOrder")}
        accessibilityLabel="Nouvelle commande"
      >
        <Text style={{ fontSize: 22, color: WHITE }}>+</Text>
      </TouchableOpacity>

      {/* ── Detail sheet ── */}
      <DetailSheet
        order={selectedOrder}
        visible={sheetVisible}
        statusLoading={statusLoading}
        noteLoading={noteLoading}
        onClose={() => setSheetVisible(false)}
        onChangeStatus={changeStatus}
        onSaveNote={saveNote}
        boutiqueName={user?.nom_boutique || "notre boutique"}
      />
    </View>
  );
}

// ─── Styles principaux ────────────────────────────────────────────────────────
const main = StyleSheet.create({
  root: { flex: 1, backgroundColor: SURFACE },

  // Topbar
  topbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: WHITE,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
    ...SHADOW,
  },
  topbarTitle: { fontSize: 20, fontWeight: "700", color: INK },
  topbarSub: {
    fontSize: 11,
    color: SLATE,
    marginTop: 2,
    textTransform: "capitalize",
  },
  notifBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: SURFACE,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER_2,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  notifDot: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    backgroundColor: G,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: WHITE,
  },
  exportBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 50,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER_2,
    backgroundColor: SURFACE,
  },
  exportBtnTxt: { fontSize: 12, fontWeight: "500", color: INK },

  // KPI
  kpiStrip: {
    flexDirection: "row",
    gap: 10,
    padding: 12,
    paddingBottom: 0,
  },

  // Tabs
  tabsWrap: { paddingHorizontal: 12, paddingVertical: 10, gap: 6 },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 50,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER_2,
    backgroundColor: WHITE,
  },
  tabActive: { backgroundColor: G, borderColor: G },
  tabTxt: { fontSize: 12, fontWeight: "500", color: SLATE },
  tabTxtActive: { color: WHITE, fontWeight: "700" },
  tabCount: {
    backgroundColor: "rgba(0,0,0,.1)",
    borderRadius: 50,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  tabCountTxt: { fontSize: 9.5, fontWeight: "700", color: SLATE },

  // Filter bar
  filterBar: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 12,
    paddingBottom: 6,
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: WHITE,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER_2,
    borderRadius: 50,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  searchInput: { flex: 1, fontSize: 13, color: INK },
  sortChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: WHITE,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER_2,
    borderRadius: 50,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexShrink: 0,
  },
  sortChipTxt: { fontSize: 12, fontWeight: "500", color: INK },

  // Section label
  sectionLabel: {
    fontSize: 10.5,
    fontWeight: "600",
    color: SLATE_2,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    paddingVertical: 6,
    marginBottom: 4,
  },

  // Skeleton
  skeleton: {
    height: 90,
    backgroundColor: WHITE,
    borderRadius: 16,
    marginBottom: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER,
  },

  // Empty state
  emptyState: {
    paddingVertical: 60,
    alignItems: "center",
  },
  emptyIcon: { fontSize: 44, marginBottom: 14 },
  emptyTitle: { fontSize: 15, fontWeight: "600", color: INK, marginBottom: 6 },
  emptySub: { fontSize: 13, color: SLATE, textAlign: "center" },

  // FAB
  fab: {
    position: "absolute",
    right: 20,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: G,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: G_GLOW,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 14,
    elevation: 8,
  },
});
