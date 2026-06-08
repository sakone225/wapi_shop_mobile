/**
 * WapiShop — DashboardScreen.tsx  v5
 * src/screens/DashboardScreen.tsx
 *
 * ✅ TabBar custom supprimé du bas (géré par Expo Router)
 * ✅ Composant TabBar conservé mais retiré du rendu
 */

import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// ─── Config ───────────────────────────────────────────────────────────────────
const API_BASE = "https://aliadjame.com/api_what/route";
const { width: SW } = Dimensions.get("window");

// ─── Tokens design ────────────────────────────────────────────────────────────
const G = "#00C16A";
const G_DEEP = "#008F4C";
const G_DARKER = "#00572E";
const G_PALE = "rgba(0,193,106,0.09)";
const INK = "#0A1628";
const INK_2 = "#0F1F38";
const SLATE = "#4A6580";
const SLATE_2 = "#7A92A8";
const SURFACE = "#F2F7F5";
const WHITE = "#FFFFFF";
const BORDER = "rgba(10,22,40,0.08)";
const AMBER = "#F59E0B";
const BLUE = "#3B82F6";
const VIOLET = "#8B5CF6";
const RED = "#EF4444";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Stats {
  month_sales: number;
  sales_growth: number;
  month_orders: number;
  new_orders: number;
  total_views: number;
  total_products: number;
}
interface Order {
  id: string;
  client_nom: string;
  city?: string;
  initials: string;
  avatar_bg: string;
  avatar_color: string;
  product: string;
  total: number;
  statut: "new" | "confirmed" | "shipped" | "done" | "cancelled";
}
interface Product {
  id: string;
  nom: string;
  prix: number;
  categorie?: string;
  nb_vues: number;
  stock_statut: "ok" | "low" | "out";
  bg?: string;
  emoji?: string;
  images?: any;
}
interface WeekDay {
  day: string;
  value: number;
  pct: number;
  opacity: number;
}
interface Country {
  pays: string;
  flag: string;
  pct: number;
}
interface Boutique {
  nom: string;
  slug: string;
  total_views: number;
  total_orders: number;
  conversion_rate: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (n: number) =>
  n ? Number(n).toLocaleString("fr-FR") + " F" : "0 F";
const fmtK = (n: number) =>
  n >= 1000 ? Math.round(n / 1000) + "k" : String(n);

const STATUS_MAP: Record<string, { label: string; bg: string; fg: string }> = {
  new: { label: "Nouveau", bg: "rgba(99,102,241,.12)", fg: "#4338CA" },
  confirmed: { label: "Confirmé", bg: "rgba(0,193,106,.12)", fg: G_DEEP },
  shipped: { label: "Livré", bg: "rgba(59,130,246,.12)", fg: "#1D4ED8" },
  done: { label: "Terminé", bg: "rgba(139,92,246,.12)", fg: "#6D28D9" },
  cancelled: { label: "Annulé", bg: "rgba(239,68,68,.10)", fg: "#991B1B" },
};

const STOCK_MAP: Record<string, { color: string; label: string }> = {
  ok: { color: G, label: "En stock" },
  low: { color: AMBER, label: "Stock faible" },
  out: { color: RED, label: "Épuisé" },
};

function enrichOrder(o: any): Order {
  return {
    ...o,
    initials:
      o.initials ||
      (o.client_nom || "??")
        .split(" ")
        .map((w: string) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2),
    avatar_bg: o.avatar_bg || "rgba(0,193,106,.15)",
    avatar_color: o.avatar_color || G_DEEP,
  };
}

function getFirstImageUrl(p: Product): string | null {
  const normalize = (e: any): string | null => {
    const url = typeof e === "string" ? e : e?.url || e?.src || "";
    return url && url.startsWith("http") && !url.startsWith("data:")
      ? url
      : null;
  };
  const raw = p.images;
  if (!raw) return null;
  if (Array.isArray(raw)) {
    for (const e of raw) {
      const u = normalize(e);
      if (u) return u;
    }
    return null;
  }
  if (typeof raw === "string") {
    if (raw.trim().startsWith("[")) {
      try {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr))
          for (const e of arr) {
            const u = normalize(e);
            if (u) return u;
          }
      } catch {}
    }
    return normalize(raw);
  }
  return null;
}

// ─── Animated count-up hook ───────────────────────────────────────────────────
function useCountUp(target: number, delay = 0) {
  const [val, setVal] = useState(0);
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    anim.setValue(0);
    const t = setTimeout(() => {
      Animated.timing(anim, {
        toValue: target,
        duration: 1100,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    }, delay);
    const id = anim.addListener(({ value: v }) => setVal(Math.round(v)));
    return () => {
      clearTimeout(t);
      anim.removeListener(id);
    };
  }, [target]);
  return val;
}

// ─── Hero card ────────────────────────────────────────────────────────────────
function HeroCard({
  boutique,
  user,
  userInitials,
  newOrders,
  onLogout,
  onNavigate,
}: {
  boutique: Boutique | null;
  user: any;
  userInitials: string;
  newOrders: number;
  onLogout?: () => void;
  onNavigate?: (s: string) => void;
}) {
  const today = new Date().toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return (
    <View style={h.card}>
      <View style={h.kente}>
        {Array.from({ length: 36 }).map((_, i) => (
          <View
            key={i}
            style={[
              h.kenteCell,
              {
                backgroundColor:
                  i % 3 === 0 ? G : i % 3 === 1 ? G_DEEP : G_DARKER,
              },
            ]}
          />
        ))}
      </View>
      <View style={h.topRow}>
        <View style={{ flex: 1 }}>
          <Text style={h.greeting}>
            Bonjour, <Text style={h.greetBold}>{user?.prenom || "…"}</Text> 👋
          </Text>
          <Text style={h.date} numberOfLines={1}>
            {today}
          </Text>
        </View>
        <View style={h.actions}>
          {newOrders > 0 && (
            <TouchableOpacity
              style={h.notifBtn}
              onPress={() => onNavigate?.("commandes")}
            >
              <Text style={{ fontSize: 17 }}>🔔</Text>
              <View style={h.badge}>
                <Text style={h.badgeText}>{newOrders}</Text>
              </View>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={h.avatar} onPress={onLogout}>
            <Text style={h.avatarText}>{userInitials}</Text>
          </TouchableOpacity>
        </View>
      </View>
      <View style={h.boutiqueRow}>
        <View style={h.boutiqueIcon}>
          <Text style={{ fontSize: 22 }}>🏪</Text>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={h.boutiqueName} numberOfLines={1}>
            {boutique?.nom || "Ma boutique"}
          </Text>
          <Text style={h.boutiqueSlug}>
            wapishop.ci/{boutique?.slug || "…"}
          </Text>
        </View>
        <View style={h.onlineChip}>
          <View style={h.onlineDot} />
          <Text style={h.onlineText}>En ligne</Text>
        </View>
      </View>
    </View>
  );
}

const h = StyleSheet.create({
  card: {
    backgroundColor: WHITE,
    borderRadius: 22,
    overflow: "hidden",
    marginBottom: 22,
    shadowColor: INK,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 5,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER,
  },
  kente: { flexDirection: "row", height: 5 },
  kenteCell: { flex: 1, height: 5 },
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    padding: 18,
    paddingBottom: 10,
  },
  greeting: {
    fontSize: 21,
    fontWeight: "300",
    color: INK,
    letterSpacing: -0.3,
  },
  greetBold: { fontWeight: "700" },
  date: {
    fontSize: 12,
    color: SLATE_2,
    marginTop: 4,
    textTransform: "capitalize",
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginLeft: 12,
  },
  notifBtn: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: G_PALE,
    borderRadius: 12,
  },
  badge: {
    position: "absolute",
    top: 5,
    right: 5,
    backgroundColor: RED,
    borderRadius: 6,
    minWidth: 14,
    height: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: WHITE,
  },
  badgeText: { fontSize: 8, fontWeight: "800", color: WHITE },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: G,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: G,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  avatarText: { fontSize: 13, fontWeight: "700", color: WHITE },
  boutiqueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    paddingHorizontal: 18,
    paddingBottom: 18,
    marginTop: 2,
  },
  boutiqueIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: G_PALE,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  boutiqueName: { fontSize: 14, fontWeight: "700", color: INK_2 },
  boutiqueSlug: { fontSize: 11.5, color: SLATE_2, marginTop: 3 },
  onlineChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(0,193,106,.1)",
    borderRadius: 50,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  onlineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: G },
  onlineText: { fontSize: 11, fontWeight: "700", color: G_DEEP },
});

// ─── Nav Action Button ────────────────────────────────────────────────────────
function NavActionBtn({
  icon,
  label,
  accent,
  badge,
  delay,
  onPress,
}: {
  icon: string;
  label: string;
  accent: string;
  badge: number;
  delay: number;
  onPress: () => void;
}) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const yAnim = useRef(new Animated.Value(10)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 350,
        delay,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(yAnim, {
        toValue: 0,
        tension: 90,
        friction: 12,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={{ flex: 1, opacity: fadeAnim, transform: [{ translateY: yAnim }] }}
    >
      <TouchableOpacity
        activeOpacity={1}
        onPressIn={() =>
          Animated.spring(pressScale, {
            toValue: 0.92,
            useNativeDriver: true,
            tension: 400,
            friction: 10,
          }).start()
        }
        onPressOut={() =>
          Animated.spring(pressScale, {
            toValue: 1,
            useNativeDriver: true,
            tension: 400,
            friction: 10,
          }).start()
        }
        onPress={onPress}
      >
        <Animated.View style={[na.btn, { transform: [{ scale: pressScale }] }]}>
          <View style={[na.strip, { backgroundColor: accent }]} />
          <View style={[na.circle, { backgroundColor: `${accent}14` }]}>
            <Text style={{ fontSize: 24 }}>{icon}</Text>
          </View>
          <Text style={na.label}>{label}</Text>
          {badge > 0 && (
            <View style={[na.badge, { backgroundColor: accent }]}>
              <Text style={na.badgeText}>{badge}</Text>
            </View>
          )}
        </Animated.View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const na = StyleSheet.create({
  btn: {
    backgroundColor: WHITE,
    borderRadius: 18,
    overflow: "hidden",
    paddingBottom: 16,
    alignItems: "center",
    gap: 9,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER,
    shadowColor: INK,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
    elevation: 4,
  },
  strip: { width: "100%", height: 5, marginBottom: 13 },
  circle: {
    width: 54,
    height: 54,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: INK_2,
    textAlign: "center",
    paddingHorizontal: 4,
  },
  badge: {
    position: "absolute",
    top: 10,
    right: 10,
    borderRadius: 9,
    minWidth: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
  },
  badgeText: { fontSize: 10, fontWeight: "800", color: WHITE },
});

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({
  icon,
  label,
  value,
  suffix = "",
  growth,
  growthLabel,
  accent,
  delay,
}: {
  icon: string;
  label: string;
  value: number;
  suffix?: string;
  growth?: number;
  growthLabel?: string;
  accent: string;
  delay: number;
}) {
  const count = useCountUp(value, delay + 200);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const yAnim = useRef(new Animated.Value(14)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 450,
        delay,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(yAnim, {
        toValue: 0,
        tension: 70,
        friction: 12,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const isUp = growth === undefined || growth >= 0;
  return (
    <Animated.View
      style={[
        sc.card,
        { opacity: fadeAnim, transform: [{ translateY: yAnim }] },
      ]}
    >
      <View style={[sc.topBar, { backgroundColor: accent }]} />
      <View style={sc.inner}>
        <View style={[sc.iconBox, { backgroundColor: `${accent}15` }]}>
          <Text style={{ fontSize: 16 }}>{icon}</Text>
        </View>
        {growth !== undefined ? (
          <View
            style={[
              sc.chip,
              {
                backgroundColor: isUp
                  ? "rgba(0,193,106,.1)"
                  : "rgba(239,68,68,.08)",
              },
            ]}
          >
            <Text style={[sc.chipTxt, { color: isUp ? G_DEEP : "#991B1B" }]}>
              {isUp ? "↑" : "↓"} {Math.abs(growth)}%
            </Text>
          </View>
        ) : growthLabel ? (
          <View style={[sc.chip, { backgroundColor: `${accent}12` }]}>
            <Text style={[sc.chipTxt, { color: accent }]}>{growthLabel}</Text>
          </View>
        ) : null}
      </View>
      <Text style={sc.value}>
        {count.toLocaleString("fr-FR")}
        {suffix}
      </Text>
      <Text style={sc.label}>{label}</Text>
      <View style={sc.track}>
        <View
          style={[
            sc.fill,
            {
              backgroundColor: accent,
              width: `${Math.min(90, Math.max(15, Math.abs(growth ?? 55)))}%`,
            },
          ]}
        />
      </View>
    </Animated.View>
  );
}

const HALF = (SW - 48) / 2;
const sc = StyleSheet.create({
  card: {
    width: HALF,
    backgroundColor: WHITE,
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER,
    shadowColor: INK,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 3,
  },
  topBar: { height: 4 },
  inner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    paddingBottom: 8,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  chip: { borderRadius: 50, paddingHorizontal: 7, paddingVertical: 3 },
  chipTxt: { fontSize: 10, fontWeight: "700" },
  value: {
    fontSize: 22,
    fontWeight: "700",
    color: INK,
    letterSpacing: -0.5,
    paddingHorizontal: 14,
  },
  label: {
    fontSize: 11.5,
    color: SLATE_2,
    paddingHorizontal: 14,
    marginTop: 2,
    marginBottom: 10,
  },
  track: {
    height: 3,
    backgroundColor: "rgba(10,22,40,.06)",
    marginHorizontal: 14,
    borderRadius: 2,
    marginBottom: 16,
    overflow: "hidden",
  },
  fill: { height: "100%", borderRadius: 2 },
});

// ─── Section head ─────────────────────────────────────────────────────────────
function SHead({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={sh.row}>
      <View style={sh.left}>
        <View style={sh.dot} />
        <Text style={sh.title}>{title}</Text>
      </View>
      {action && (
        <TouchableOpacity onPress={onAction}>
          <Text style={sh.action}>{action} →</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
const sh = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  left: { flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: G },
  title: { fontSize: 14, fontWeight: "700", color: INK },
  action: { fontSize: 12.5, fontWeight: "600", color: G },
});

// ─── iOS Card ─────────────────────────────────────────────────────────────────
function ICard({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: any;
}) {
  return <View style={[ic.card, style]}>{children}</View>;
}
const ic = StyleSheet.create({
  card: {
    backgroundColor: WHITE,
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER,
    shadowColor: INK,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
});

// ─── Order Row ────────────────────────────────────────────────────────────────
function OrderRow({ order }: { order: Order }) {
  const s = STATUS_MAP[order.statut] || {
    label: order.statut,
    bg: BORDER,
    fg: SLATE,
  };
  return (
    <View style={or.row}>
      <View style={[or.av, { backgroundColor: order.avatar_bg }]}>
        <Text style={[or.avTxt, { color: order.avatar_color }]}>
          {order.initials}
        </Text>
      </View>
      <View style={or.info}>
        <Text style={or.name}>{order.client_nom}</Text>
        <Text style={or.prod} numberOfLines={1}>
          {order.product}
        </Text>
      </View>
      <View style={or.right}>
        <Text style={or.amount}>{fmt(order.total)}</Text>
        <View style={[or.pill, { backgroundColor: s.bg }]}>
          <Text style={[or.pillTxt, { color: s.fg }]}>{s.label}</Text>
        </View>
      </View>
    </View>
  );
}
const or = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  av: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  avTxt: { fontSize: 12, fontWeight: "700" },
  info: { flex: 1, minWidth: 0 },
  name: { fontSize: 13.5, fontWeight: "600", color: INK },
  prod: { fontSize: 12, color: SLATE_2, marginTop: 2 },
  right: { alignItems: "flex-end", gap: 5 },
  amount: { fontSize: 13, fontWeight: "700", color: INK },
  pill: { borderRadius: 50, paddingHorizontal: 9, paddingVertical: 3 },
  pillTxt: { fontSize: 10, fontWeight: "700" },
});

// ─── Weekly Bar ───────────────────────────────────────────────────────────────
function WeeklyBar({ bar, maxVal }: { bar: WeekDay; maxVal: number }) {
  const fillW = useRef(new Animated.Value(0)).current;
  const pct = maxVal > 0 ? (bar.value / maxVal) * 100 : 0;
  useEffect(() => {
    Animated.spring(fillW, {
      toValue: pct,
      tension: 55,
      friction: 10,
      useNativeDriver: false,
    }).start();
  }, [pct]);
  return (
    <View style={wb.row}>
      <Text style={wb.day}>{bar.day}</Text>
      <View style={wb.track}>
        <Animated.View
          style={[
            wb.fill,
            {
              width: fillW.interpolate({
                inputRange: [0, 100],
                outputRange: ["0%", "100%"],
              }),
            },
          ]}
        />
        {bar.value > 0 && <Text style={wb.lbl}>{fmtK(bar.value)}</Text>}
      </View>
    </View>
  );
}
const wb = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8 },
  day: { width: 28, fontSize: 11, fontWeight: "600", color: SLATE_2 },
  track: {
    flex: 1,
    height: 22,
    backgroundColor: "rgba(10,22,40,.04)",
    borderRadius: 7,
    overflow: "hidden",
    position: "relative",
    justifyContent: "center",
  },
  fill: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: G,
    borderRadius: 7,
  },
  lbl: {
    position: "absolute",
    right: 9,
    fontSize: 10,
    fontWeight: "700",
    color: WHITE,
  },
});

// ─── Product Row ──────────────────────────────────────────────────────────────
function ProductRow({ p }: { p: Product }) {
  const img = getFirstImageUrl(p);
  const sm = STOCK_MAP[p.stock_statut] || {
    color: SLATE_2,
    label: p.stock_statut,
  };
  return (
    <View style={pr.row}>
      <View style={[pr.thumb, { backgroundColor: p.bg || G_PALE }]}>
        {img ? (
          <Image source={{ uri: img }} style={pr.img} />
        ) : (
          <Text style={{ fontSize: 18 }}>{p.emoji || "📦"}</Text>
        )}
      </View>
      <View style={pr.info}>
        <Text style={pr.name} numberOfLines={1}>
          {p.nom}
        </Text>
        <Text style={pr.meta}>
          {p.categorie || "Autre"} · {p.nb_vues} vues
        </Text>
      </View>
      <View style={pr.right}>
        <View style={pr.stock}>
          <View style={[pr.dot, { backgroundColor: sm.color }]} />
          <Text style={pr.stockLbl}>{sm.label}</Text>
        </View>
        <Text style={pr.price}>{fmt(p.prix)}</Text>
      </View>
    </View>
  );
}
const pr = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    overflow: "hidden",
  },
  img: { width: "100%", height: "100%", resizeMode: "cover" },
  info: { flex: 1, minWidth: 0 },
  name: { fontSize: 13.5, fontWeight: "600", color: INK },
  meta: { fontSize: 11.5, color: SLATE_2, marginTop: 2 },
  right: { alignItems: "flex-end", gap: 5 },
  stock: { flexDirection: "row", alignItems: "center", gap: 4 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  stockLbl: { fontSize: 10.5, color: SLATE },
  price: { fontSize: 13, fontWeight: "700", color: INK },
});

// ─── DASHBOARD SCREEN ─────────────────────────────────────────────────────────
interface DashboardScreenProps {
  token?: string;
  user?: { prenom: string; nom: string; email: string };
  onNavigate?: (screen: string) => void;
  onLogout?: () => void;
}

export default function DashboardScreen({
  token,
  user: propUser,
  onNavigate,
  onLogout,
}: DashboardScreenProps) {
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [apiError, setApiError] = useState("");
  const [user, setUser] = useState(propUser || null);
  const [boutique, setBoutique] = useState<Boutique | null>(null);
  const [stats, setStats] = useState<Stats>({
    month_sales: 0,
    sales_growth: 0,
    month_orders: 0,
    new_orders: 0,
    total_views: 0,
    total_products: 0,
  });
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [weekly, setWeekly] = useState<WeekDay[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [copied, setCopied] = useState(false);

  const scrollY = useRef(new Animated.Value(0)).current;
  const headerOp = scrollY.interpolate({
    inputRange: [0, 70],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  async function fetchDashboard(silent = false) {
    if (!silent) setLoading(true);
    setApiError("");
    try {
      const res = await fetch(`${API_BASE}/dashboard/index.php?action=all`, {
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Erreur API");
      const d = data.data;
      if (d.boutique) setBoutique(d.boutique);
      if (d.stats) setStats(d.stats);
      if (d.recent_orders) setOrders(d.recent_orders.map(enrichOrder));
      if (d.popular_products) setProducts(d.popular_products);
      if (d.weekly_sales) setWeekly(d.weekly_sales);
      if (d.top_countries) setCountries(d.top_countries);
      if (!user && d.boutique)
        setUser({ prenom: d.boutique.nom || "…", nom: "", email: "" });
    } catch (e: any) {
      setApiError(e.message || "Erreur de connexion");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    if (propUser) setUser(propUser);
    fetchDashboard();
  }, [token]);

  const userInitials = user
    ? ((user.prenom?.[0] || "") + (user.nom?.[0] || "")).toUpperCase() || "?"
    : "?";
  const convRate = stats.total_views
    ? ((stats.month_orders / stats.total_views) * 100).toFixed(1)
    : "0.0";
  const maxWeekly = Math.max(...weekly.map((b) => b.value), 1);

  // ── Loader ────────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={[s.loader, { paddingTop: insets.top }]}>
        <StatusBar barStyle="dark-content" />
        <View style={s.loaderBox}>
          <Text style={{ fontSize: 28 }}>🛍️</Text>
        </View>
        <Text style={s.loaderTxt}>Chargement…</Text>
      </View>
    );
  }

  // ── Rendu ─────────────────────────────────────────────────────────────────────
  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Sticky header translucide */}
      <Animated.View style={[s.sticky, { opacity: headerOp }]}>
        <Text style={s.stickyTitle}>WapiShop</Text>
      </Animated.View>

      <Animated.ScrollView
        style={s.scroll}
        contentContainerStyle={[
          s.content,
          { paddingBottom: insets.bottom + 24 },
        ]}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false },
        )}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchDashboard(true);
            }}
            tintColor={G}
          />
        }
      >
        {/* ── HERO CARD ── */}
        <HeroCard
          boutique={boutique}
          user={user}
          userInitials={userInitials}
          newOrders={stats.new_orders}
          onLogout={onLogout}
          onNavigate={onNavigate}
        />

        {/* ── ERREUR ── */}
        {apiError ? (
          <View style={s.errBanner}>
            <Text style={s.errTxt}>⚠️ {apiError}</Text>
            <TouchableOpacity
              onPress={() => {
                setApiError("");
                fetchDashboard();
              }}
            >
              <Text style={[s.errTxt, { fontWeight: "700" }]}>Réessayer →</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* ── NAVIGATION ── */}
        <Text style={s.sectionLbl}>Navigation</Text>
        <View style={s.navGrid}>
          <NavActionBtn
            icon="📦"
            label="Commandes"
            accent={G}
            badge={stats.new_orders}
            delay={0}
            onPress={() => onNavigate?.("commandes")}
          />
          <NavActionBtn
            icon="🛍️"
            label="Produits"
            accent={BLUE}
            badge={0}
            delay={55}
            onPress={() => onNavigate?.("produits")}
          />
          <NavActionBtn
            icon="💬"
            label="Messages"
            accent={VIOLET}
            badge={0}
            delay={110}
            onPress={() => onNavigate?.("conversations")}
          />
          <NavActionBtn
            icon="⚙️"
            label="Paramètres"
            accent={SLATE}
            badge={0}
            delay={165}
            onPress={() => onNavigate?.("parametres")}
          />
        </View>

        {/* ── STATS ── */}
        <Text style={s.sectionLbl}>Ce mois</Text>
        <View style={s.statsGrid}>
          <StatCard
            icon="💰"
            label="Ventes du mois"
            value={stats.month_sales}
            growth={stats.sales_growth}
            accent={G}
            delay={0}
          />
          <StatCard
            icon="📦"
            label="Commandes"
            value={stats.month_orders}
            growthLabel={`+${stats.new_orders} new`}
            accent={AMBER}
            delay={60}
          />
          <StatCard
            icon="👁"
            label="Vues boutique"
            value={stats.total_views}
            growthLabel={`${stats.total_products} produits`}
            accent={BLUE}
            delay={110}
          />
          <StatCard
            icon="⭐"
            label="Conversion"
            value={parseFloat(convRate)}
            suffix="%"
            growth={parseFloat(convRate)}
            accent={VIOLET}
            delay={160}
          />
        </View>

        {/* ── COMMANDES RÉCENTES ── */}
        <ICard style={s.section}>
          <SHead
            title="Commandes récentes"
            action="Voir tout"
            onAction={() => onNavigate?.("commandes")}
          />
          {orders.length > 0 ? (
            orders.map((o) => <OrderRow key={o.id} order={o} />)
          ) : (
            <View style={s.empty}>
              <Text style={s.emptyIcon}>📭</Text>
              <Text style={s.emptyTxt}>Aucune commande récente</Text>
            </View>
          )}
        </ICard>

        {/* ── VENTES 7 JOURS ── */}
        {weekly.length > 0 && (
          <ICard style={s.section}>
            <SHead title="Ventes · 7 derniers jours" />
            <View
              style={{
                paddingHorizontal: 16,
                paddingTop: 4,
                paddingBottom: 14,
              }}
            >
              {weekly.map((b) => (
                <WeeklyBar key={b.day} bar={b} maxVal={maxWeekly} />
              ))}
            </View>
          </ICard>
        )}

        {/* ── PRODUITS POPULAIRES ── */}
        <ICard style={s.section}>
          <SHead
            title="Produits populaires"
            action="Gérer"
            onAction={() => onNavigate?.("produits")}
          />
          {products.length > 0 ? (
            products.map((p) => <ProductRow key={p.id} p={p} />)
          ) : (
            <View style={s.empty}>
              <Text style={s.emptyIcon}>📦</Text>
              <Text style={s.emptyTxt}>Aucun produit</Text>
            </View>
          )}
        </ICard>

        {/* ── TOP PAYS ── */}
        {countries.length > 0 && (
          <ICard style={s.section}>
            <SHead title="Top Pays 🌍" />
            {countries.map((c) => (
              <View key={c.pays} style={s.countryRow}>
                <Text style={{ fontSize: 18 }}>{c.flag}</Text>
                <Text style={s.countryName}>{c.pays}</Text>
                <View style={s.countryTrack}>
                  <View style={[s.countryFill, { width: `${c.pct}%` }]} />
                </View>
                <Text style={s.countryPct}>{c.pct}%</Text>
              </View>
            ))}
          </ICard>
        )}

        {/* ── LIEN BOUTIQUE ── */}
        <ICard style={s.section}>
          <SHead title="Mon lien boutique" />
          <View style={{ padding: 16 }}>
            <Text style={s.linkHint}>
              Partagez pour recevoir des commandes WhatsApp
            </Text>
            <View style={s.linkBox}>
              <Text style={{ fontSize: 13 }}>🔗</Text>
              <Text style={s.linkTxt} numberOfLines={1}>
                wapishop.ci/
                <Text style={{ color: G_DEEP, fontWeight: "700" }}>
                  {boutique?.slug || "…"}
                </Text>
              </Text>
              <TouchableOpacity
                style={s.copyBtn}
                onPress={() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
              >
                <Text style={s.copyBtnTxt}>
                  {copied ? "✓ Copié" : "Copier"}
                </Text>
              </TouchableOpacity>
            </View>
            <View style={s.linkStats}>
              {[
                {
                  val: (boutique?.total_views || 0).toLocaleString("fr-FR"),
                  lbl: "visites",
                },
                { val: String(boutique?.total_orders || 0), lbl: "commandes" },
                {
                  val: `${boutique?.conversion_rate || 0}%`,
                  lbl: "conversion",
                },
              ].map((item) => (
                <View key={item.lbl} style={s.linkStat}>
                  <Text style={s.linkStatVal}>{item.val}</Text>
                  <Text style={s.linkStatLbl}>{item.lbl}</Text>
                </View>
              ))}
            </View>
          </View>
        </ICard>

        {/* ── ZERO COMMISSION ── */}
        <View style={s.zeroCard}>
          <Text style={{ fontSize: 28 }}>💚</Text>
          <View style={{ flex: 1 }}>
            <Text style={s.zeroTitle}>Zéro commission</Text>
            <Text style={s.zeroSub}>
              100 % des ventes vous reviennent. Aucun frais caché.
            </Text>
          </View>
        </View>

        {/* ✅ TabBar custom SUPPRIMÉ — géré par Expo Router _layout.tsx */}
      </Animated.ScrollView>
    </View>
  );
}

// ─── Styles racine ────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: SURFACE },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16 },

  // Loader
  loader: {
    flex: 1,
    backgroundColor: SURFACE,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
  },
  loaderBox: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: G_PALE,
    alignItems: "center",
    justifyContent: "center",
  },
  loaderTxt: { fontSize: 14, color: SLATE },

  // Sticky
  sticky: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 50,
    backgroundColor: "rgba(242,247,245,0.94)",
    zIndex: 10,
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  stickyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: INK,
    letterSpacing: -0.3,
  },

  // Section label iOS grouped
  sectionLbl: {
    fontSize: 12,
    fontWeight: "600",
    color: SLATE,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 10,
    marginLeft: 2,
    marginTop: 4,
  },

  // Nav actions grid
  navGrid: { flexDirection: "row", gap: 10, marginBottom: 24 },

  // Stats
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 24,
  },

  // Section
  section: { marginBottom: 14 },

  // Empty
  empty: { paddingVertical: 30, alignItems: "center", gap: 8 },
  emptyIcon: { fontSize: 28 },
  emptyTxt: { fontSize: 13, color: SLATE },

  // Country
  countryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  countryName: { flex: 1, fontSize: 13, fontWeight: "500", color: INK },
  countryTrack: {
    width: 60,
    height: 5,
    backgroundColor: BORDER,
    borderRadius: 3,
    overflow: "hidden",
  },
  countryFill: { height: "100%", backgroundColor: G, borderRadius: 3 },
  countryPct: {
    width: 34,
    fontSize: 11,
    fontWeight: "700",
    color: SLATE_2,
    textAlign: "right",
  },

  // Link boutique
  linkHint: { fontSize: 12.5, color: SLATE, lineHeight: 18, marginBottom: 10 },
  linkBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    backgroundColor: "rgba(10,22,40,.04)",
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    marginBottom: 12,
  },
  linkTxt: { flex: 1, fontSize: 12.5, color: INK },
  copyBtn: {
    backgroundColor: G,
    borderRadius: 50,
    paddingHorizontal: 14,
    paddingVertical: 7,
    shadowColor: G,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 3,
  },
  copyBtnTxt: { fontSize: 11.5, fontWeight: "700", color: WHITE },
  linkStats: { flexDirection: "row", gap: 8 },
  linkStat: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    backgroundColor: "rgba(0,193,106,.06)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(0,193,106,.12)",
  },
  linkStatVal: {
    fontSize: 17,
    fontWeight: "700",
    color: INK,
    letterSpacing: -0.3,
  },
  linkStatLbl: { fontSize: 10.5, color: SLATE_2, marginTop: 2 },

  // Zero commission
  zeroCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: INK_2,
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
    shadowColor: INK,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 5,
  },
  zeroTitle: { fontSize: 14, fontWeight: "700", color: WHITE, marginBottom: 3 },
  zeroSub: { fontSize: 12, color: "rgba(255,255,255,.4)", lineHeight: 18 },

  // Error
  errBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(239,68,68,.07)",
    borderRadius: 12,
    padding: 13,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "rgba(239,68,68,.14)",
  },
  errTxt: { fontSize: 13, color: "#7F1D1D" },
});
