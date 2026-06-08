/**
 * WapiShop — ProductsScreen.tsx
 * src/screens/ProductsScreen.tsx
 *
 * FIXES:
 *  1. "Text strings must be rendered within a <Text>" — toutes les strings nues supprimées
 *  2. DetailModal : sheet bottom vide → passage à presentationStyle="pageSheet"
 *     + contenu complet (galerie, stats, description, méta, footer)
 */

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Animated,
    Dimensions,
    Image,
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
import AddProductScreen from "./AddProductScreen";

// ─── Config ───────────────────────────────────────────────────────────────────
const API_BASE = "https://aliadjame.com/api_what/route/produits/index.php";
const { width: SW } = Dimensions.get("window");
const CARD_W = (SW - 16 * 2 - 12) / 2;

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
const RED = "#EF4444";
const BLUE = "#3B82F6";
const VIOLET = "#8B5CF6";

// ─── Types ────────────────────────────────────────────────────────────────────
interface ParsedImage {
  url: string;
  couleur: string;
  couleur_hex: string | null;
  taille: string;
}

interface Product {
  id: number;
  nom: string;
  prix: number;
  prix_barre?: number;
  categorie?: string;
  stock?: number | null;
  stock_max?: number;
  stock_statut: "ok" | "low" | "out";
  statut: "actif" | "brouillon";
  visible: boolean;
  en_vedette?: boolean;
  nb_ventes: number;
  nb_vues: number;
  images?: any;
  slug?: string;
  reference?: string;
  description?: string;
}

interface ProductsScreenProps {
  token?: string;
  user?: any;
  onNavigate?: (screen: string, params?: any) => void;
  onBack?: () => void;
}

// ─── Cat data ─────────────────────────────────────────────────────────────────
const CAT_BG: Record<string, string> = {
  mode: "#FFF5E4",
  wax: "#FDF4E8",
  cosmetiques: "#FCE4EC",
  alimentation: "#E8F5E9",
  electronique: "#E3F2FD",
  bijoux: "#FFF0F3",
  maison: "#F3E5F5",
  artisanat: "#FFF9C4",
  chaussures: "#E8F5E9",
  autre: "#EEF2FF",
};
const CAT_EMOJI: Record<string, string> = {
  mode: "👗",
  wax: "🧣",
  cosmetiques: "💄",
  alimentation: "🍽️",
  electronique: "📱",
  bijoux: "💍",
  maison: "🏠",
  artisanat: "🎨",
  chaussures: "👠",
  autre: "📦",
};
const CAT_LABEL: Record<string, string> = {
  mode: "Mode",
  wax: "Pagnes & Wax",
  cosmetiques: "Cosmétiques",
  alimentation: "Alimentation",
  electronique: "Électronique",
  bijoux: "Bijoux",
  maison: "Maison",
  artisanat: "Artisanat",
  chaussures: "Chaussures",
  autre: "Autre",
};

const CATEGORY_TABS = [
  { value: "all", label: "Tous", icon: "📦" },
  { value: "mode", label: "Mode", icon: "👗" },
  { value: "wax", label: "Wax", icon: "🧣" },
  { value: "bijoux", label: "Bijoux", icon: "💍" },
  { value: "cosmetiques", label: "Cosmétiques", icon: "💄" },
  { value: "chaussures", label: "Chaussures", icon: "👠" },
  { value: "alimentation", label: "Alimentation", icon: "🍽️" },
  { value: "autre", label: "Autre", icon: "🗂️" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function fmtAmount(n?: number) {
  return n ? Number(n).toLocaleString("fr-FR") + " F" : "0 F";
}
function discountPct(p: Product) {
  if (!p.prix || !p.prix_barre || p.prix_barre <= p.prix) return 0;
  return Math.round((1 - p.prix / p.prix_barre) * 100);
}
function stockColor(s: string) {
  return { ok: G, low: AMBER, out: RED }[s] || G;
}
function stockLabel(s: string) {
  return { ok: "En stock", low: "Faible", out: "Épuisé" }[s] || "En stock";
}
function stockBg(s: string) {
  return (
    {
      ok: "rgba(0,193,106,.15)",
      low: "rgba(245,158,11,.15)",
      out: "rgba(239,68,68,.12)",
    }[s] || "rgba(0,193,106,.15)"
  );
}

function getParsedImages(product: Product | null): ParsedImage[] {
  if (!product) return [];
  const raw = product.images;
  if (!raw) return [];

  const normalize = (entry: any): ParsedImage | null => {
    if (typeof entry === "string") {
      if (!entry.startsWith("http") || entry.startsWith("data:")) return null;
      return { url: entry, couleur: "", couleur_hex: null, taille: "" };
    }
    if (typeof entry === "object" && entry !== null) {
      const url = entry.url || entry.src || "";
      if (!url || !url.startsWith("http") || url.startsWith("data:"))
        return null;
      return {
        url,
        couleur: entry.couleur || "",
        couleur_hex: entry.couleur_hex || null,
        taille: entry.taille || "",
      };
    }
    return null;
  };

  if (Array.isArray(raw))
    return raw.map(normalize).filter(Boolean) as ParsedImage[];
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed))
          return parsed.map(normalize).filter(Boolean) as ParsedImage[];
      } catch {}
    }
    if (trimmed.startsWith("http") && !trimmed.startsWith("data:")) {
      return [{ url: trimmed, couleur: "", couleur_hex: null, taille: "" }];
    }
  }
  return [];
}

function getFirstImageUrl(product: Product): string | null {
  const imgs = getParsedImages(product);
  return imgs.length ? imgs[0].url : null;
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
        <Text style={styles.kpiVal}>{value}</Text>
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

// ─── PRODUCT CARD (grid) ──────────────────────────────────────────────────────
function ProductCard({
  product,
  onPress,
  onDelete,
  onToggleVisibility,
  delay,
}: {
  product: Product;
  onPress: () => void;
  onDelete: () => void;
  onToggleVisibility: () => void;
  delay: number;
}) {
  const anim = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const imgUrl = getFirstImageUrl(product);
  const disc = discountPct(product);
  const catBg = CAT_BG[product.categorie || "autre"] || "#EEF2FF";
  const emoji = CAT_EMOJI[product.categorie || "autre"] || "📦";
  const imgs = getParsedImages(product);

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 400,
      delay,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <Animated.View
      style={[
        styles.productCard,
        {
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [12, 0],
              }),
            },
            { scale },
          ],
        },
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.95}
        onPress={onPress}
        onPressIn={() =>
          Animated.spring(scale, {
            toValue: 0.97,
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
        {/* Thumb */}
        <View style={[styles.cardThumb, { backgroundColor: catBg }]}>
          {imgUrl ? (
            <Image
              source={{ uri: imgUrl }}
              style={styles.cardImg}
              resizeMode="cover"
            />
          ) : (
            <Text style={{ fontSize: 42 }}>{emoji}</Text>
          )}

          {/* Stock badge */}
          <View
            style={[
              styles.stockBadge,
              { backgroundColor: stockBg(product.stock_statut) },
            ]}
          >
            <View
              style={[
                styles.stockDotSm,
                { backgroundColor: stockColor(product.stock_statut) },
              ]}
            />
            <Text
              style={[
                styles.stockBadgeText,
                { color: stockColor(product.stock_statut) },
              ]}
            >
              {stockLabel(product.stock_statut)}
            </Text>
          </View>

          {/* ✅ FIX: pas de string nue — on garde null si false */}
          {product.en_vedette ? (
            <View style={styles.featuredBadge}>
              <Text style={{ fontSize: 10 }}>⭐</Text>
            </View>
          ) : null}

          {!product.visible ? (
            <View style={styles.hiddenOverlay}>
              <Text style={{ fontSize: 18 }}>🙈</Text>
              <Text style={styles.hiddenText}>Masqué</Text>
            </View>
          ) : null}

          {imgs.length > 1 ? (
            <View style={styles.photoCount}>
              <Text style={styles.photoCountText}>📷 {imgs.length}</Text>
            </View>
          ) : null}

          <View
            style={[
              styles.statutBadge,
              {
                backgroundColor:
                  product.statut === "brouillon"
                    ? "rgba(245,158,11,.88)"
                    : "rgba(0,143,76,.88)",
              },
            ]}
          >
            <View style={styles.statutDot} />
            <Text style={styles.statutText}>
              {product.statut === "brouillon" ? "Brouillon" : "Actif"}
            </Text>
          </View>
        </View>

        {/* Body */}
        <View style={styles.cardBody}>
          <Text style={styles.cardCat}>
            {CAT_LABEL[product.categorie || ""] || "Autre"}
          </Text>
          <Text style={styles.cardName} numberOfLines={2}>
            {product.nom}
          </Text>

          <View style={styles.cardPriceRow}>
            <Text style={styles.cardPrice}>{fmtAmount(product.prix)}</Text>
            {product.prix_barre && product.prix_barre > product.prix ? (
              <Text style={styles.cardOld}>
                {fmtAmount(product.prix_barre)}
              </Text>
            ) : null}
            {disc > 0 ? (
              <View style={styles.discBadge}>
                <Text style={styles.discText}>-{disc}%</Text>
              </View>
            ) : null}
          </View>

          {/* ✅ FIX: pas de {" "} ni string nue entre composants */}
          <View style={styles.cardMeta}>
            <Text style={styles.cardMetaItem}>🛍 {product.nb_ventes}</Text>
            <Text style={styles.cardMetaItem}>👁 {product.nb_vues}</Text>
          </View>

          <View style={styles.cardActions}>
            <TouchableOpacity
              style={[
                styles.cardActionBtn,
                {
                  flex: 1,
                  backgroundColor: product.visible
                    ? "rgba(10,22,40,.05)"
                    : "rgba(0,193,106,.08)",
                },
              ]}
              onPress={onToggleVisibility}
            >
              <Text
                style={[
                  styles.cardActionText,
                  { color: product.visible ? SLATE : G_DEEP },
                ]}
              >
                {product.visible ? "🙈 Masquer" : "👁 Afficher"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cardDeleteBtn} onPress={onDelete}>
              <Text style={{ fontSize: 14 }}>🗑️</Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ─── PRODUCT ROW (list) ───────────────────────────────────────────────────────
function ProductRow({
  product,
  onPress,
  onDelete,
  onToggleVisibility,
}: {
  product: Product;
  onPress: () => void;
  onDelete: () => void;
  onToggleVisibility: () => void;
}) {
  const imgUrl = getFirstImageUrl(product);
  const catBg = CAT_BG[product.categorie || "autre"] || "#EEF2FF";
  const emoji = CAT_EMOJI[product.categorie || "autre"] || "📦";

  return (
    <TouchableOpacity
      style={[styles.prodRow, !product.visible && { opacity: 0.65 }]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={[styles.rowThumb, { backgroundColor: catBg }]}>
        {imgUrl ? (
          <Image
            source={{ uri: imgUrl }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
        ) : (
          <Text style={{ fontSize: 18 }}>{emoji}</Text>
        )}
      </View>

      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.rowName} numberOfLines={1}>
          {product.nom}
        </Text>
        {/* ✅ FIX: tout dans un seul <Text>, pas de concaténation avec {" "} */}
        <Text style={styles.rowMeta} numberOfLines={1}>
          {(CAT_LABEL[product.categorie || ""] || "Autre") +
            " · " +
            product.nb_vues +
            " vues"}
        </Text>
      </View>

      <View style={styles.rowRight}>
        <Text style={styles.rowPrice}>{fmtAmount(product.prix)}</Text>
        <View
          style={[
            styles.stockPill,
            { backgroundColor: stockBg(product.stock_statut) },
          ]}
        >
          <Text
            style={[
              styles.stockPillText,
              { color: stockColor(product.stock_statut) },
            ]}
          >
            {stockLabel(product.stock_statut)}
          </Text>
        </View>
      </View>

      <View style={styles.rowActions}>
        <TouchableOpacity style={styles.rowBtn} onPress={onToggleVisibility}>
          <Text style={{ fontSize: 13 }}>{product.visible ? "🙈" : "👁"}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.rowBtn} onPress={onDelete}>
          <Text style={{ fontSize: 13 }}>🗑️</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

// ─── DETAIL MODAL ─────────────────────────────────────────────────────────────
// ✅ FIX: on utilise presentationStyle="pageSheet" (natif iOS) au lieu d'un
//    bottom-sheet manuel avec Animated — plus fiable, contenu toujours visible.
function DetailModal({
  product,
  visible,
  onClose,
  onToggleVisibility,
  onEdit,
}: {
  product: Product | null;
  visible: boolean;
  onClose: () => void;
  onToggleVisibility: (p: Product) => void;
  onEdit: (p: Product) => void;
}) {
  const insets = useSafeAreaInsets();
  const [imgIdx, setImgIdx] = useState(0);

  useEffect(() => {
    setImgIdx(0);
  }, [product?.id]);

  if (!product) return null;

  const imgs = getParsedImages(product);
  const disc = discountPct(product);
  const catBg = CAT_BG[product.categorie || "autre"] || "#EEF2FF";
  const emoji = CAT_EMOJI[product.categorie || "autre"] || "📦";
  const imgUrl = imgs[imgIdx]?.url || null;

  // Couleurs uniques
  const uniqueColors: { label: string; hex: string | null; idx: number }[] = [];
  const seen: string[] = [];
  imgs.forEach((img, idx) => {
    if (img.couleur && !seen.includes(img.couleur)) {
      seen.push(img.couleur);
      uniqueColors.push({ label: img.couleur, hex: img.couleur_hex, idx });
    }
  });

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={Platform.OS === "ios" ? "pageSheet" : "overFullScreen"}
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.detailRoot,
          { paddingTop: Platform.OS === "android" ? insets.top : 0 },
        ]}
      >
        <StatusBar barStyle="dark-content" />

        {/* ── Header ─────────────────────────────────────────────────── */}
        <View style={styles.detailHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.detailCat}>
              {CAT_LABEL[product.categorie || ""] || "Autre"}
            </Text>
            <Text style={styles.detailName} numberOfLines={2}>
              {product.nom}
            </Text>
            <View style={styles.detailBadges}>
              <View
                style={[
                  styles.statusPill,
                  {
                    backgroundColor:
                      product.statut === "brouillon"
                        ? "rgba(245,158,11,.12)"
                        : "rgba(0,193,106,.1)",
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusPillText,
                    {
                      color:
                        product.statut === "brouillon" ? "#92400E" : G_DEEP,
                    },
                  ]}
                >
                  {product.statut === "brouillon" ? "✏️ Brouillon" : "✅ Actif"}
                </Text>
              </View>
              <View
                style={[
                  styles.statusPill,
                  {
                    backgroundColor: product.visible
                      ? "rgba(59,130,246,.1)"
                      : "rgba(10,22,40,.05)",
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusPillText,
                    { color: product.visible ? BLUE : SLATE },
                  ]}
                >
                  {product.visible ? "👁 Visible" : "🙈 Masqué"}
                </Text>
              </View>
              {product.en_vedette ? (
                <View
                  style={[
                    styles.statusPill,
                    { backgroundColor: "rgba(245,158,11,.1)" },
                  ]}
                >
                  <Text style={[styles.statusPillText, { color: "#92400E" }]}>
                    ⭐ En vedette
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* ── Scrollable body ────────────────────────────────────────── */}
        <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
          {/* Image principale */}
          <View style={[styles.detailImgMain, { backgroundColor: catBg }]}>
            {imgUrl ? (
              <Image
                source={{ uri: imgUrl }}
                style={{ width: "100%", height: "100%" }}
                resizeMode="cover"
              />
            ) : (
              <Text style={{ fontSize: 70 }}>{emoji}</Text>
            )}
            {imgs.length > 1 ? (
              <View style={styles.imgCounter}>
                <Text style={styles.imgCounterText}>
                  {imgIdx + 1}/{imgs.length}
                </Text>
              </View>
            ) : null}
            {imgs[imgIdx]?.couleur ? (
              <View style={styles.imgTag}>
                <Text style={styles.imgTagText}>🎨 {imgs[imgIdx].couleur}</Text>
              </View>
            ) : null}
          </View>

          {/* Miniatures */}
          {imgs.length > 1 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.thumbsRow}
              contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
            >
              {imgs.map((img, i) => (
                <TouchableOpacity
                  key={i}
                  onPress={() => setImgIdx(i)}
                  style={[
                    styles.thumbItem,
                    i === imgIdx && styles.thumbItemActive,
                  ]}
                >
                  <Image
                    source={{ uri: img.url }}
                    style={{ width: "100%", height: "100%", borderRadius: 8 }}
                    resizeMode="cover"
                  />
                  {img.couleur_hex ? (
                    <View
                      style={[
                        styles.thumbDot,
                        { backgroundColor: img.couleur_hex },
                      ]}
                    />
                  ) : null}
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : null}

          {/* Sélecteur couleurs */}
          {uniqueColors.length > 1 ? (
            <View style={styles.colorSelector}>
              <Text style={styles.colorSelectorLabel}>
                Couleurs disponibles
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6, paddingHorizontal: 16 }}
              >
                {uniqueColors.map((c, ci) => (
                  <TouchableOpacity
                    key={ci}
                    onPress={() => setImgIdx(c.idx)}
                    style={[
                      styles.colorChip,
                      imgIdx === c.idx && styles.colorChipActive,
                    ]}
                  >
                    {c.hex ? (
                      <View
                        style={[
                          styles.colorChipSwatch,
                          { backgroundColor: c.hex },
                        ]}
                      />
                    ) : null}
                    <Text
                      style={[
                        styles.colorChipText,
                        imgIdx === c.idx && { color: G_DEEP },
                      ]}
                    >
                      {c.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          ) : null}

          {/* Stats */}
          <View style={styles.detailStats}>
            {[
              { val: fmtAmount(product.prix), lbl: "Prix" },
              { val: String(product.nb_ventes), lbl: "Ventes" },
              { val: String(product.nb_vues), lbl: "Vues" },
              { val: String(imgs.length), lbl: "Photos" },
            ].map((s) => (
              <View key={s.lbl} style={styles.detailStat}>
                <Text style={styles.detailStatVal}>{s.val}</Text>
                <Text style={styles.detailStatLbl}>{s.lbl}</Text>
              </View>
            ))}
          </View>

          {/* Prix barré + remise */}
          {disc > 0 ? (
            <View style={styles.detailPriceRow}>
              <Text style={styles.detailOldPrice}>
                {fmtAmount(product.prix_barre)}
              </Text>
              <View style={styles.discBadge}>
                <Text style={styles.discText}>-{disc}% de remise</Text>
              </View>
            </View>
          ) : null}

          {/* Stock bar */}
          {product.stock != null ? (
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Stock</Text>
              <View style={styles.stockBarRow}>
                <View style={styles.stockBarTrack}>
                  <View
                    style={[
                      styles.stockBarFill,
                      {
                        width: `${
                          product.stock_max
                            ? Math.min(
                                (product.stock / product.stock_max) * 100,
                                100,
                              )
                            : 80
                        }%`,
                        backgroundColor: stockColor(product.stock_statut),
                      },
                    ]}
                  />
                </View>
                <Text style={styles.stockQty}>{product.stock} unités</Text>
              </View>
            </View>
          ) : null}

          {/* Description */}
          {!!product.description ? (
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Description</Text>
              <Text style={styles.detailDesc}>{product.description}</Text>
            </View>
          ) : null}

          {/* Méta */}
          {product.reference || product.slug ? (
            <View style={styles.detailMetaGrid}>
              {product.reference ? (
                <View style={styles.detailMetaItem}>
                  <Text style={styles.detailMetaLbl}>Référence</Text>
                  <Text style={styles.detailMetaVal}>{product.reference}</Text>
                </View>
              ) : null}
              {product.slug ? (
                <View style={styles.detailMetaItem}>
                  <Text style={styles.detailMetaLbl}>Slug</Text>
                  <Text style={[styles.detailMetaVal, { color: G_DEEP }]}>
                    {product.slug}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}

          <View style={{ height: 24 }} />
        </ScrollView>

        {/* ── Footer ─────────────────────────────────────────────────── */}
        <View
          style={[styles.detailFooter, { paddingBottom: insets.bottom || 16 }]}
        >
          <TouchableOpacity
            style={styles.detailBtnSecondary}
            onPress={() => {
              onToggleVisibility(product);
              onClose();
            }}
          >
            <Text style={styles.detailBtnSecondaryText}>
              {product.visible ? "🙈 Masquer" : "👁 Rendre visible"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.detailBtnPrimary}
            onPress={() => {
              onEdit(product);
              onClose();
            }}
          >
            <Text style={styles.detailBtnPrimaryText}>✏️ Modifier</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// ─── PRODUCTS SCREEN ──────────────────────────────────────────────────────────
export default function ProductsScreen({
  token,
  user,
  onNavigate,
  onBack,
}: ProductsScreenProps) {
  const insets = useSafeAreaInsets();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [apiError, setApiError] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [search, setSearch] = useState("");
  const [activeCat, setActiveCat] = useState("all");
  const [stockFilter, setStockFilter] = useState<"all" | "ok" | "low" | "out">(
    "all",
  );
  const [statutFilter, setStatutFilter] = useState<
    "all" | "actif" | "brouillon"
  >("all");
  const [showStockPicker, setShowStockPicker] = useState(false);
  const [showStatutPicker, setShowStatutPicker] = useState(false);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [editProductId, setEditProductId] = useState<string | null>(null);

  const authHeaders = useCallback(
    () => ({
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }),
    [token],
  );

  async function loadProducts(silent = false) {
    if (!silent) setLoading(true);
    setApiError("");
    try {
      const res = await fetch(`${API_BASE}?action=list&limit=100`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (data.success) setProducts(data.data || []);
      else setApiError(data.error || "Impossible de charger les produits");
    } catch {
      setApiError("Erreur réseau. Vérifiez votre connexion.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, [token]);

  async function toggleVisibility(product: Product) {
    const prev = product.visible;
    setProducts((ps) =>
      ps.map((p) => (p.id === product.id ? { ...p, visible: !prev } : p)),
    );
    try {
      const res = await fetch(
        `${API_BASE}?action=toggle_visible&id=${product.id}`,
        {
          method: "PUT",
          headers: authHeaders(),
        },
      );
      const data = await res.json();
      if (!data.success)
        setProducts((ps) =>
          ps.map((p) => (p.id === product.id ? { ...p, visible: prev } : p)),
        );
    } catch {
      setProducts((ps) =>
        ps.map((p) => (p.id === product.id ? { ...p, visible: prev } : p)),
      );
    }
  }

  function confirmDelete(product: Product) {
    Alert.alert(
      `Supprimer "${product.nom}" ?`,
      "Cette action est irréversible. Le produit sera définitivement supprimé.",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            setProducts((ps) => ps.filter((p) => p.id !== product.id));
            try {
              const res = await fetch(
                `${API_BASE}?action=delete&id=${product.id}`,
                {
                  method: "DELETE",
                  headers: authHeaders(),
                },
              );
              const data = await res.json();
              if (!data.success) loadProducts(true);
            } catch {
              loadProducts(true);
            }
          },
        },
      ],
    );
  }

  const filtered = products
    .filter((p) => {
      if (activeCat !== "all" && p.categorie !== activeCat) return false;
      if (stockFilter !== "all" && p.stock_statut !== stockFilter) return false;
      if (statutFilter !== "all" && p.statut !== statutFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.nom.toLowerCase().includes(q) ||
          (p.reference || "").toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => (b.nb_ventes || 0) - (a.nb_ventes || 0));

  const total = products.length;
  const visible = products.filter((p) => p.visible).length;
  const totalSales = products.reduce((s, p) => s + (p.nb_ventes || 0), 0);
  const brouillons = products.filter((p) => p.statut === "brouillon").length;

  const kpis = [
    { icon: "📦", label: "Total", value: total, accent: G, pct: 100 },
    {
      icon: "👁",
      label: "Visibles",
      value: visible,
      accent: BLUE,
      pct: total ? Math.round((visible / total) * 100) : 0,
    },
    {
      icon: "📊",
      label: "Ventes",
      value: totalSales,
      accent: AMBER,
      pct: Math.min(totalSales, 100),
    },
    {
      icon: "✏️",
      label: "Brouillons",
      value: brouillons,
      accent: VIOLET,
      pct: total ? Math.round((brouillons / total) * 100) : 0,
    },
  ];

  const scrollY = useRef(new Animated.Value(0)).current;
  const headerOp = scrollY.interpolate({
    inputRange: [0, 60],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      <Animated.View style={[styles.stickyHeader, { opacity: headerOp }]}>
        <Text style={styles.stickyTitle}>Produits</Text>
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
              loadProducts(true);
            }}
            tintColor={G}
          />
        }
      >
        {/* Topbar */}
        <View style={styles.topbar}>
          <View style={{ flex: 1 }}>
            <Text style={styles.topbarTitle}>Produits</Text>
            <Text style={styles.topbarSub}>
              {filtered.length + " produit" + (filtered.length > 1 ? "s" : "")}
            </Text>
          </View>
          <View style={styles.topbarRight}>
            <TouchableOpacity
              style={[
                styles.viewToggleBtn,
                viewMode === "grid" && styles.viewToggleBtnActive,
              ]}
              onPress={() => setViewMode("grid")}
            >
              <Text style={{ fontSize: 14 }}>⊞</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.viewToggleBtn,
                viewMode === "list" && styles.viewToggleBtnActive,
              ]}
              onPress={() => setViewMode("list")}
            >
              <Text style={{ fontSize: 14 }}>☰</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => setShowAddProduct(true)}
            >
              <Text style={styles.addBtnText}>＋ Ajouter</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Search */}
        <View style={styles.searchWrap}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Nom, référence…"
            placeholderTextColor="rgba(74,101,128,0.4)"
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
        {!loading ? (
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
        ) : null}

        {/* Category tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.catScroll}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 6 }}
        >
          {CATEGORY_TABS.map((tab) => {
            const count =
              tab.value === "all"
                ? products.length
                : products.filter((p) => p.categorie === tab.value).length;
            const active = activeCat === tab.value;
            return (
              <TouchableOpacity
                key={tab.value}
                style={[styles.catTab, active && styles.catTabActive]}
                onPress={() => setActiveCat(tab.value)}
              >
                <Text
                  style={[styles.catTabText, active && styles.catTabTextActive]}
                >
                  {tab.icon + " " + tab.label}
                </Text>
                <View
                  style={[
                    styles.catTabCount,
                    active && styles.catTabCountActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.catTabCountText,
                      active && { color: "rgba(255,255,255,.8)" },
                    ]}
                  >
                    {count}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Filters */}
        <View style={styles.filtersRow}>
          <TouchableOpacity
            style={[
              styles.filterChip,
              stockFilter !== "all" && styles.filterChipActive,
            ]}
            onPress={() => setShowStockPicker((v) => !v)}
          >
            <Text style={styles.filterChipText}>
              {"📶 " +
                (stockFilter === "all"
                  ? "Tous stocks"
                  : stockLabel(stockFilter))}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterChip,
              statutFilter !== "all" && styles.filterChipActive,
            ]}
            onPress={() => setShowStatutPicker((v) => !v)}
          >
            <Text style={styles.filterChipText}>
              {"🔘 " +
                (statutFilter === "all"
                  ? "Tous statuts"
                  : statutFilter === "actif"
                    ? "Actifs"
                    : "Brouillons")}
            </Text>
          </TouchableOpacity>

          {stockFilter !== "all" ||
          statutFilter !== "all" ||
          activeCat !== "all" ? (
            <TouchableOpacity
              style={styles.resetBtn}
              onPress={() => {
                setStockFilter("all");
                setStatutFilter("all");
                setActiveCat("all");
              }}
            >
              <Text style={styles.resetBtnText}>Réinitialiser</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {showStockPicker ? (
          <View style={styles.pickerSheet}>
            {[
              { value: "all", label: "Tous les stocks" },
              { value: "ok", label: "✅ En stock" },
              { value: "low", label: "⚠️ Stock faible" },
              { value: "out", label: "❌ Épuisé" },
            ].map((opt) => (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.pickerItem,
                  stockFilter === opt.value && styles.pickerItemActive,
                ]}
                onPress={() => {
                  setStockFilter(opt.value as any);
                  setShowStockPicker(false);
                }}
              >
                <Text
                  style={[
                    styles.pickerItemText,
                    stockFilter === opt.value && {
                      color: G,
                      fontWeight: "700",
                    },
                  ]}
                >
                  {opt.label}
                </Text>
                {stockFilter === opt.value ? (
                  <Text style={{ color: G }}>✓</Text>
                ) : null}
              </TouchableOpacity>
            ))}
          </View>
        ) : null}

        {showStatutPicker ? (
          <View style={styles.pickerSheet}>
            {[
              { value: "all", label: "Tous les statuts" },
              { value: "actif", label: "✅ Actifs" },
              { value: "brouillon", label: "✏️ Brouillons" },
            ].map((opt) => (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.pickerItem,
                  statutFilter === opt.value && styles.pickerItemActive,
                ]}
                onPress={() => {
                  setStatutFilter(opt.value as any);
                  setShowStatutPicker(false);
                }}
              >
                <Text
                  style={[
                    styles.pickerItemText,
                    statutFilter === opt.value && {
                      color: G,
                      fontWeight: "700",
                    },
                  ]}
                >
                  {opt.label}
                </Text>
                {statutFilter === opt.value ? (
                  <Text style={{ color: G }}>✓</Text>
                ) : null}
              </TouchableOpacity>
            ))}
          </View>
        ) : null}

        {/* API Error */}
        {!!apiError ? (
          <View style={styles.errBanner}>
            <Text style={styles.errText}>{"⚠️ " + apiError}</Text>
            <TouchableOpacity onPress={() => setApiError("")}>
              <Text style={styles.errClose}>✕</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Loading */}
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={G} />
            <Text style={styles.loadingText}>Chargement des produits…</Text>
          </View>
        ) : filtered.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={{ fontSize: 42, marginBottom: 12 }}>
              {products.length === 0 ? "🛍️" : "🔍"}
            </Text>
            <Text style={styles.emptyTitle}>
              {products.length === 0
                ? "Aucun produit encore"
                : "Aucun produit trouvé"}
            </Text>
            <Text style={styles.emptySub}>
              {products.length === 0
                ? "Ajoutez votre premier produit et commencez à vendre via WhatsApp !"
                : "Modifiez vos filtres."}
            </Text>
            {products.length === 0 ? (
              <TouchableOpacity
                style={styles.emptyBtn}
                onPress={() => setShowAddProduct(true)}
              >
                <Text style={styles.emptyBtnText}>＋ Ajouter un produit</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : viewMode === "grid" ? (
          <View style={styles.grid}>
            {filtered.map((p, i) => (
              <ProductCard
                key={p.id}
                product={p}
                delay={i * 40}
                onPress={() => {
                  setDetailProduct(p);
                  setDetailVisible(true);
                }}
                onDelete={() => confirmDelete(p)}
                onToggleVisibility={() => toggleVisibility(p)}
              />
            ))}
            <TouchableOpacity
              style={styles.addCard}
              onPress={() => setShowAddProduct(true)}
            >
              <Text style={styles.addCardIcon}>＋</Text>
              <Text style={styles.addCardLabel}>Ajouter un produit</Text>
              <Text style={styles.addCardSub}>Photo · Prix · Description</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.listWrap}>
            {filtered.map((p) => (
              <ProductRow
                key={p.id}
                product={p}
                onPress={() => {
                  setDetailProduct(p);
                  setDetailVisible(true);
                }}
                onDelete={() => confirmDelete(p)}
                onToggleVisibility={() => toggleVisibility(p)}
              />
            ))}
          </View>
        )}
      </Animated.ScrollView>

      <DetailModal
        product={detailProduct}
        visible={detailVisible}
        onClose={() => setDetailVisible(false)}
        onToggleVisibility={(p) => toggleVisibility(p)}
        onEdit={(p) => {
          setEditProductId(String(p.id));
          setDetailVisible(false);
          setShowAddProduct(true);
        }}
      />
      <Modal
        visible={showAddProduct}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowAddProduct(false)}
      >
        <AddProductScreen
          token={token}
          user={user}
          productId={editProductId}
          onBack={() => {
            setShowAddProduct(false);
            setEditProductId(null);
            loadProducts(true); // ← recharge la liste après ajout
          }}
        />
      </Modal>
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
  topbarRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  viewToggleBtn: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: WHITE,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
  },
  viewToggleBtnActive: {
    borderColor: G,
    backgroundColor: "rgba(0,193,106,.08)",
  },
  addBtn: {
    backgroundColor: G,
    borderRadius: 50,
    paddingHorizontal: 14,
    paddingVertical: 8,
    shadowColor: G,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 5,
  },
  addBtnText: { color: WHITE, fontSize: 12, fontWeight: "700" },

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

  catScroll: { marginBottom: 12 },
  catTab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: WHITE,
    borderRadius: 50,
    borderWidth: 1,
    borderColor: BORDER,
  },
  catTabActive: {
    backgroundColor: G,
    borderColor: G,
    shadowColor: G,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 4,
  },
  catTabText: { fontSize: 12, fontWeight: "500", color: SLATE },
  catTabTextActive: { color: WHITE, fontWeight: "700" },
  catTabCount: {
    backgroundColor: "rgba(10,22,40,.08)",
    borderRadius: 50,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  catTabCountActive: { backgroundColor: "rgba(255,255,255,.22)" },
  catTabCountText: { fontSize: 10, fontWeight: "700", color: SLATE },

  filtersRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
    flexWrap: "wrap",
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: WHITE,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 50,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  filterChipActive: { borderColor: G, backgroundColor: "rgba(0,193,106,.07)" },
  filterChipText: { fontSize: 12, fontWeight: "500", color: INK },
  resetBtn: {
    backgroundColor: "rgba(239,68,68,.08)",
    borderRadius: 50,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: "rgba(239,68,68,.2)",
  },
  resetBtnText: { fontSize: 12, fontWeight: "600", color: RED },

  pickerSheet: {
    backgroundColor: WHITE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    overflow: "hidden",
    marginBottom: 10,
    ...SHADOW,
  },
  pickerItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  pickerItemActive: { backgroundColor: "rgba(0,193,106,.05)" },
  pickerItemText: { fontSize: 13.5, color: INK },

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
  emptySub: {
    fontSize: 13,
    color: SLATE,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 20,
  },
  emptyBtn: {
    backgroundColor: G,
    borderRadius: 50,
    paddingHorizontal: 22,
    paddingVertical: 12,
    shadowColor: G,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  emptyBtnText: { color: WHITE, fontSize: 14, fontWeight: "700" },

  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },

  productCard: {
    width: CARD_W,
    backgroundColor: WHITE,
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER,
    ...SHADOW,
  },
  cardThumb: {
    width: "100%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    overflow: "hidden",
  },
  cardImg: { ...StyleSheet.absoluteFillObject },
  stockBadge: {
    position: "absolute",
    bottom: 8,
    left: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 50,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  stockDotSm: { width: 5, height: 5, borderRadius: 3 },
  stockBadgeText: { fontSize: 10, fontWeight: "700" },
  featuredBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    backgroundColor: AMBER,
    borderRadius: 50,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  hiddenOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(10,22,40,.55)",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  hiddenText: { color: WHITE, fontSize: 11, fontWeight: "600" },
  photoCount: {
    position: "absolute",
    top: 8,
    left: 8,
    backgroundColor: "rgba(10,22,40,.65)",
    borderRadius: 50,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  photoCountText: { color: WHITE, fontSize: 9.5, fontWeight: "700" },
  statutBadge: {
    position: "absolute",
    bottom: 8,
    right: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 50,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,.15)",
  },
  statutDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,.7)",
  },
  statutText: { color: WHITE, fontSize: 9, fontWeight: "700" },

  cardBody: { padding: 12 },
  cardCat: {
    fontSize: 9.5,
    fontWeight: "700",
    color: G_DEEP,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  cardName: {
    fontSize: 13,
    fontWeight: "600",
    color: INK,
    lineHeight: 18,
    marginBottom: 6,
  },
  cardPriceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 5,
    marginBottom: 5,
  },
  cardPrice: { fontSize: 15, fontWeight: "700", color: INK },
  cardOld: { fontSize: 11, color: SLATE_2, textDecorationLine: "line-through" },
  discBadge: {
    backgroundColor: "rgba(0,193,106,.1)",
    borderRadius: 50,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  discText: { fontSize: 10, fontWeight: "700", color: G_DEEP },
  cardMeta: { flexDirection: "row", gap: 10, marginBottom: 10 },
  cardMetaItem: { fontSize: 10.5, color: SLATE, fontWeight: "500" },
  cardActions: { flexDirection: "row", gap: 6, alignItems: "center" },
  cardActionBtn: {
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  cardActionText: { fontSize: 11, fontWeight: "600" },
  cardDeleteBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: "rgba(239,68,68,.08)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(239,68,68,.15)",
  },

  addCard: {
    width: CARD_W,
    borderRadius: 18,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: BORDER,
    minHeight: 200,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  addCardIcon: { fontSize: 28, color: SLATE_2, marginBottom: 8 },
  addCardLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: SLATE,
    textAlign: "center",
    marginBottom: 3,
  },
  addCardSub: { fontSize: 11, color: SLATE_2, textAlign: "center" },

  listWrap: {
    backgroundColor: WHITE,
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER,
    ...SHADOW,
  },
  prodRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  rowThumb: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    overflow: "hidden",
  },
  rowName: { fontSize: 13, fontWeight: "600", color: INK },
  rowMeta: { fontSize: 11, color: SLATE_2, marginTop: 2 },
  rowRight: { alignItems: "flex-end", gap: 4 },
  rowPrice: { fontSize: 13, fontWeight: "700", color: INK },
  stockPill: { borderRadius: 50, paddingHorizontal: 7, paddingVertical: 2 },
  stockPillText: { fontSize: 10, fontWeight: "700" },
  rowActions: { flexDirection: "row", gap: 4 },
  rowBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: SURFACE,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
  },

  // ── Detail modal ──
  detailRoot: { flex: 1, backgroundColor: WHITE },
  detailHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  detailCat: {
    fontSize: 10,
    fontWeight: "700",
    color: G_DEEP,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  detailName: { fontSize: 19, fontWeight: "700", color: INK, lineHeight: 24 },
  detailBadges: {
    flexDirection: "row",
    gap: 6,
    marginTop: 8,
    flexWrap: "wrap",
  },
  statusPill: { borderRadius: 50, paddingHorizontal: 10, paddingVertical: 4 },
  statusPillText: { fontSize: 11, fontWeight: "600" },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: SURFACE,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtnText: { fontSize: 13, color: SLATE, fontWeight: "600" },

  detailImgMain: {
    width: "100%",
    height: 260,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  imgCounter: {
    position: "absolute",
    bottom: 10,
    right: 10,
    backgroundColor: "rgba(10,22,40,.55)",
    borderRadius: 50,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  imgCounterText: { fontSize: 11, fontWeight: "700", color: WHITE },
  imgTag: {
    position: "absolute",
    bottom: 10,
    left: 10,
    backgroundColor: "rgba(0,193,106,.9)",
    borderRadius: 50,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  imgTagText: { color: WHITE, fontSize: 11, fontWeight: "600" },

  thumbsRow: { marginTop: 10 },
  thumbItem: {
    width: 52,
    height: 52,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: BORDER,
    overflow: "hidden",
    position: "relative",
  },
  thumbItemActive: { borderColor: G },
  thumbDot: {
    position: "absolute",
    bottom: 3,
    right: 3,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: WHITE,
  },

  colorSelector: { paddingVertical: 10, marginTop: 4 },
  colorSelectorLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: SLATE_2,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  colorChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 50,
    borderWidth: 1.5,
    borderColor: BORDER,
    backgroundColor: WHITE,
  },
  colorChipActive: { borderColor: G, backgroundColor: "rgba(0,193,106,.08)" },
  colorChipSwatch: { width: 12, height: 12, borderRadius: 6 },
  colorChipText: { fontSize: 12, fontWeight: "600", color: INK },

  detailStats: { flexDirection: "row", padding: 16, gap: 8 },
  detailStat: {
    flex: 1,
    backgroundColor: SURFACE,
    borderRadius: 12,
    padding: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: BORDER,
  },
  detailStatVal: {
    fontSize: 16,
    fontWeight: "700",
    color: INK,
    letterSpacing: -0.3,
  },
  detailStatLbl: { fontSize: 10, color: SLATE_2, marginTop: 2 },

  detailPriceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  detailOldPrice: {
    fontSize: 14,
    color: SLATE_2,
    textDecorationLine: "line-through",
  },

  detailSection: { paddingHorizontal: 16, marginBottom: 16 },
  detailSectionTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: SLATE_2,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  stockBarRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  stockBarTrack: {
    flex: 1,
    height: 6,
    backgroundColor: BORDER,
    borderRadius: 3,
    overflow: "hidden",
  },
  stockBarFill: { height: "100%", borderRadius: 3 },
  stockQty: { fontSize: 11, color: SLATE_2, fontWeight: "500" },
  detailDesc: { fontSize: 13.5, color: INK, lineHeight: 21, fontWeight: "300" },

  detailMetaGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  detailMetaItem: {
    backgroundColor: SURFACE,
    borderRadius: 10,
    padding: 10,
    minWidth: "45%",
    flex: 1,
    borderWidth: 1,
    borderColor: BORDER,
  },
  detailMetaLbl: {
    fontSize: 10,
    fontWeight: "700",
    color: SLATE_2,
    textTransform: "uppercase",
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  detailMetaVal: { fontSize: 12.5, fontWeight: "600", color: INK },

  detailFooter: {
    flexDirection: "row",
    gap: 10,
    padding: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BORDER,
    backgroundColor: SURFACE,
  },
  detailBtnSecondary: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: BORDER,
    backgroundColor: WHITE,
    alignItems: "center",
  },
  detailBtnSecondaryText: { fontSize: 13, fontWeight: "500", color: SLATE },
  detailBtnPrimary: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: G,
    alignItems: "center",
    shadowColor: G,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  detailBtnPrimaryText: { fontSize: 13, fontWeight: "700", color: WHITE },
});
