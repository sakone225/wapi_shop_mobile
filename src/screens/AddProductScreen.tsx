/**
 * WapiShop — AddProductScreen.tsx
 * src/screens/AddProductScreen.tsx
 *
 * Formulaire d'ajout/modification de produit en 3 étapes :
 *   Étape 0 — Infos & Photos
 *   Étape 1 — Prix & Stock
 *   Étape 2 — Options & Publication
 *
 * Après soumission réussie → onBack() ramène automatiquement sur ProductsScreen
 *
 * Corrections apportées :
 *  ✅ Interface ImageCard complète avec onOpenColorPicker
 *  ✅ Styles imgc.colorRow + imgc.colorSwatch ajoutés
 *  ✅ ColorPickerModal synchronise la couleur via useEffect(visible)
 *  ✅ Upload réel vers cloud AEEMCI via react-native-image-picker
 *  ✅ react-native-wheel-color-picker pour le picker de couleur
 */

import * as ImagePicker from "expo-image-picker";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Animated,
    Dimensions,
    Image,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ColorPicker from "react-native-wheel-color-picker";

// ─── Config ───────────────────────────────────────────────────────────────────
const API_BASE = "https://aliadjame.com/api_what/route/produits/index.php";
const CLOUD_UPLOAD_URL = "https://api.aeemci-ce.ci/cloud/upload.php";
const CLOUD_API_KEY = "SAKONE25_04_2026_medias";

// ─── Tokens ───────────────────────────────────────────────────────────────────
const G = "#00C16A";
const G_DEEP = "#008F4C";
const INK = "#0A1628";
const SLATE = "#4A6580";
const SLATE_2 = "#7A92A8";
const SURFACE = "#F4F9F6";
const WHITE = "#FFFFFF";
const BORDER = "rgba(10,22,40,0.09)";
const RED = "#EF4444";

const { width: SW } = Dimensions.get("window");

// ─── Types ────────────────────────────────────────────────────────────────────
interface ProductImage {
  url: string;
  couleur: string;
  couleur_hex: string;
  taille: string;
}

interface ProductForm {
  name: string;
  description: string;
  category: string;
  subcategory: string;
  tags: string[];
  price: string;
  comparePrice: string;
  stock: string;
  delivery: string[];
  images: ProductImage[];
  visible: boolean;
  featured: boolean;
  ref: string;
}

interface AddProductScreenProps {
  token?: string;
  user?: any;
  productId?: string | null;
  onBack?: () => void;
  onNavigate?: (screen: string, params?: any) => void;
}

// ─── Données statiques ────────────────────────────────────────────────────────
const CATEGORIES = [
  { value: "mode", label: "👗 Mode & Vêtements" },
  { value: "wax", label: "🧣 Pagnes & Tissus Wax" },
  { value: "cosmetiques", label: "💄 Beauté & Cosmétiques" },
  { value: "alimentation", label: "🍽️ Alimentation & Boissons" },
  { value: "electronique", label: "📱 Téléphonie & Électronique" },
  { value: "bijoux", label: "💍 Bijoux & Accessoires" },
  { value: "maison", label: "🏠 Maison & Déco" },
  { value: "artisanat", label: "🎨 Artisanat Ivoirien" },
  { value: "chaussures", label: "👠 Chaussures" },
  { value: "autre", label: "📦 Autre" },
];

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

const DELIVERY_OPTIONS = [
  { value: "retrait", icon: "🏪", label: "Retrait boutique" },
  { value: "livraison", icon: "🛵", label: "Livraison domicile" },
  { value: "express", icon: "⚡", label: "Express" },
];

const STEPS = [
  { label: "Infos & Photos", icon: "📝" },
  { label: "Prix & Stock", icon: "💰" },
  { label: "Publication", icon: "🚀" },
];

const SHADOW = {
  shadowColor: "rgba(10,22,40,0.10)",
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 1,
  shadowRadius: 14,
  elevation: 4,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function fmtAmount(n: string | number) {
  const num = typeof n === "string" ? parseFloat(n) : n;
  if (!num || isNaN(num)) return "—";
  return Number(num).toLocaleString("fr-FR") + " F";
}

function discountPct(price: string, comparePrice: string) {
  const p = parseFloat(price),
    c = parseFloat(comparePrice);
  if (!p || !c || c <= p) return 0;
  return Math.round((1 - p / c) * 100);
}

// ─── STEP INDICATOR ───────────────────────────────────────────────────────────
function StepIndicator({
  currentStep,
  onStepPress,
}: {
  currentStep: number;
  onStepPress: (i: number) => void;
}) {
  return (
    <View style={si.wrap}>
      {STEPS.map((step, i) => {
        const active = currentStep === i;
        const done = currentStep > i;
        return (
          <React.Fragment key={step.label}>
            <TouchableOpacity
              style={[si.step, active && si.stepActive, done && si.stepDone]}
              onPress={() => onStepPress(i)}
              activeOpacity={0.8}
            >
              <View
                style={[si.dot, active && si.dotActive, done && si.dotDone]}
              >
                {done ? (
                  <Text style={{ fontSize: 10 }}>✓</Text>
                ) : (
                  <Text style={{ fontSize: 11 }}>{step.icon}</Text>
                )}
              </View>
              <Text
                style={[
                  si.label,
                  active && si.labelActive,
                  done && si.labelDone,
                ]}
                numberOfLines={1}
              >
                {step.label}
              </Text>
            </TouchableOpacity>
            {i < STEPS.length - 1 ? (
              <View style={[si.connector, done && si.connectorDone]} />
            ) : null}
          </React.Fragment>
        );
      })}
    </View>
  );
}

const si = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: WHITE,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  step: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 50,
    backgroundColor: SURFACE,
    borderWidth: 1,
    borderColor: BORDER,
  },
  stepActive: {
    backgroundColor: G,
    borderColor: G,
    shadowColor: G,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 4,
  },
  stepDone: {
    backgroundColor: "rgba(0,193,106,.1)",
    borderColor: "rgba(0,193,106,.25)",
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(10,22,40,.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  dotActive: { backgroundColor: "rgba(255,255,255,.22)" },
  dotDone: { backgroundColor: G },
  label: { fontSize: 11, fontWeight: "500", color: SLATE },
  labelActive: { color: WHITE, fontWeight: "700" },
  labelDone: { color: G_DEEP, fontWeight: "600" },
  connector: {
    flex: 1,
    height: 2,
    backgroundColor: BORDER,
    borderRadius: 1,
    marginHorizontal: 2,
  },
  connectorDone: { backgroundColor: G },
});

// ─── SECTION CARD ─────────────────────────────────────────────────────────────
function SectionCard({
  title,
  icon,
  children,
  badge,
}: {
  title: string;
  icon: string;
  children: React.ReactNode;
  badge?: string;
}) {
  return (
    <View style={sc.card}>
      <View style={sc.header}>
        <View style={sc.iconWrap}>
          <Text style={{ fontSize: 13 }}>{icon}</Text>
        </View>
        <Text style={sc.title}>{title}</Text>
        {badge ? (
          <View style={sc.badge}>
            <Text style={sc.badgeText}>{badge}</Text>
          </View>
        ) : null}
      </View>
      <View style={sc.body}>{children}</View>
    </View>
  );
}

const sc = StyleSheet.create({
  card: {
    backgroundColor: WHITE,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER,
    marginBottom: 14,
    overflow: "hidden",
    ...SHADOW,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: "rgba(0,193,106,.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: { flex: 1, fontSize: 14, fontWeight: "700", color: INK },
  badge: {
    backgroundColor: "rgba(0,193,106,.1)",
    borderRadius: 50,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: "rgba(0,193,106,.2)",
  },
  badgeText: { fontSize: 10.5, fontWeight: "700", color: G_DEEP },
  body: { padding: 18, gap: 14 },
});

// ─── FIELD ────────────────────────────────────────────────────────────────────
function Field({
  label,
  required,
  hint,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={f.wrap}>
      <View style={f.labelRow}>
        <Text style={f.label}>{label}</Text>
        {required ? <Text style={f.required}>*</Text> : null}
        {hint ? <Text style={f.hint}>{hint}</Text> : null}
      </View>
      {children}
      {error ? <Text style={f.error}>{error}</Text> : null}
    </View>
  );
}

const f = StyleSheet.create({
  wrap: { gap: 6 },
  labelRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  label: { fontSize: 12.5, fontWeight: "600", color: INK },
  required: { color: G, fontSize: 13, fontWeight: "700" },
  hint: { fontSize: 11, fontWeight: "400", color: SLATE_2, marginLeft: 4 },
  error: { fontSize: 11.5, color: RED, fontWeight: "500" },
});

// ─── INPUT ────────────────────────────────────────────────────────────────────
function StyledInput({
  value,
  onChangeText,
  placeholder,
  multiline,
  numberOfLines,
  maxLength,
  keyboardType,
  affix,
  style,
}: any) {
  const [focused, setFocused] = useState(false);
  const inputStyle = [
    inp.input,
    focused && inp.focused,
    affix && inp.affixed,
    multiline && { minHeight: 90, textAlignVertical: "top" as const },
    style,
  ];
  const el = (
    <TextInput
      style={inputStyle}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor="rgba(74,101,128,0.4)"
      multiline={multiline}
      numberOfLines={numberOfLines}
      maxLength={maxLength}
      keyboardType={keyboardType || "default"}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    />
  );
  if (!affix) return el;
  return (
    <View style={[inp.affixWrap, focused && inp.affixFocused]}>
      <View style={inp.affixPre}>
        <Text style={inp.affixText}>{affix}</Text>
      </View>
      {el}
    </View>
  );
}

const inp = StyleSheet.create({
  input: {
    width: "100%",
    padding: 11,
    paddingHorizontal: 13,
    borderWidth: 1.5,
    borderColor: BORDER,
    borderRadius: 10,
    fontSize: 13.5,
    color: INK,
    backgroundColor: WHITE,
  },
  focused: {
    borderColor: G,
    shadowColor: "rgba(0,193,106,.15)",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 2,
  },
  affixWrap: {
    flexDirection: "row",
    borderWidth: 1.5,
    borderColor: BORDER,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: WHITE,
  },
  affixFocused: { borderColor: G },
  affixPre: {
    paddingHorizontal: 11,
    paddingVertical: 11,
    backgroundColor: SURFACE,
    borderRightWidth: 1.5,
    borderRightColor: BORDER,
    justifyContent: "center",
  },
  affixText: { fontSize: 11, fontWeight: "700", color: SLATE_2 },
  affixed: { borderWidth: 0, borderRadius: 0, flex: 1 },
});

// ─── CATEGORY PICKER MODAL ────────────────────────────────────────────────────
function CategoryPickerModal({
  visible,
  selected,
  onSelect,
  onClose,
}: {
  visible: boolean;
  selected: string;
  onSelect: (v: string) => void;
  onClose: () => void;
}) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={Platform.OS === "ios" ? "pageSheet" : "overFullScreen"}
      onRequestClose={onClose}
    >
      <View style={cpk.root}>
        <View style={cpk.header}>
          <Text style={cpk.title}>Choisir une catégorie</Text>
          <TouchableOpacity style={cpk.closeBtn} onPress={onClose}>
            <Text style={cpk.closeTxt}>✕</Text>
          </TouchableOpacity>
        </View>
        <ScrollView>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.value}
              style={[cpk.item, selected === cat.value && cpk.itemActive]}
              onPress={() => {
                onSelect(cat.value);
                onClose();
              }}
            >
              <Text
                style={[
                  cpk.itemText,
                  selected === cat.value && {
                    color: G_DEEP,
                    fontWeight: "700",
                  },
                ]}
              >
                {cat.label}
              </Text>
              {selected === cat.value ? (
                <Text style={{ color: G, fontSize: 16 }}>✓</Text>
              ) : null}
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    </Modal>
  );
}

const cpk = StyleSheet.create({
  root: { flex: 1, backgroundColor: WHITE },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  title: { fontSize: 17, fontWeight: "700", color: INK },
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
  closeTxt: { fontSize: 13, color: SLATE, fontWeight: "600" },
  item: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  itemActive: { backgroundColor: "rgba(0,193,106,.05)" },
  itemText: { fontSize: 14, color: INK },
});

// ─── COLOR PICKER MODAL ───────────────────────────────────────────────────────
// ✅ FIX : useEffect synchronise la couleur à chaque ouverture
function ColorPickerModal({
  visible,
  initialColor,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  initialColor: string;
  onConfirm: (hex: string) => void;
  onClose: () => void;
}) {
  const [color, setColor] = useState(initialColor || "#00C16A");

  // ✅ Réinitialise la couleur chaque fois qu'on ouvre le modal (nouvelle image)
  useEffect(() => {
    if (visible) {
      setColor(initialColor || "#00C16A");
    }
  }, [visible, initialColor]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={Platform.OS === "ios" ? "pageSheet" : "overFullScreen"}
      onRequestClose={onClose}
    >
      <View style={clr.root}>
        {/* Header */}
        <View style={clr.header}>
          <Text style={clr.title}>🎨 Choisir une couleur</Text>
          <TouchableOpacity style={clr.closeBtn} onPress={onClose}>
            <Text style={clr.closeTxt}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* Wheel picker */}
        <View style={clr.pickerWrap}>
          <ColorPicker
            color={color}
            onColorChange={setColor}
            thumbSize={40}
            sliderSize={40}
            noSnap={true}
            row={false}
          />
        </View>

        {/* Aperçu couleur sélectionnée */}
        <View style={[clr.preview, { backgroundColor: color }]}>
          <Text style={clr.previewTxt}>{color.toUpperCase()}</Text>
        </View>

        {/* Boutons */}
        <View style={clr.footer}>
          <TouchableOpacity style={clr.cancelBtn} onPress={onClose}>
            <Text style={clr.cancelTxt}>Annuler</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={clr.confirmBtn}
            onPress={() => {
              onConfirm(color);
              onClose();
            }}
          >
            <Text style={clr.confirmTxt}>✓ Confirmer</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const clr = StyleSheet.create({
  root: { flex: 1, backgroundColor: WHITE },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  title: { fontSize: 17, fontWeight: "700", color: INK },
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
  closeTxt: { fontSize: 13, color: SLATE, fontWeight: "600" },
  pickerWrap: {
    flex: 1,
    padding: 24,
  },
  preview: {
    marginHorizontal: 20,
    marginBottom: 12,
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  previewTxt: {
    fontSize: 14,
    fontWeight: "700",
    color: WHITE,
    textShadowColor: "rgba(0,0,0,0.3)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  footer: {
    flexDirection: "row",
    gap: 10,
    padding: 20,
    paddingBottom: 36,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: BORDER,
    alignItems: "center",
  },
  cancelTxt: { fontSize: 14, fontWeight: "500", color: SLATE },
  confirmBtn: {
    flex: 2,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: G,
    alignItems: "center",
    shadowColor: G,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  confirmTxt: { fontSize: 14, fontWeight: "700", color: WHITE },
});

// ─── IMAGE CARD ───────────────────────────────────────────────────────────────
// ✅ FIX : interface complète avec onOpenColorPicker
// ✅ FIX : colorRow + colorSwatch dans les styles imgc
function ImageCard({
  image,
  index,
  isMain,
  onRemove,
  onMoveUp,
  onMoveDown,
  onUpdateMeta,
  onOpenColorPicker,
}: {
  image: ProductImage;
  index: number;
  isMain: boolean;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onUpdateMeta: (field: keyof ProductImage, value: string) => void;
  onOpenColorPicker: () => void; // ✅ présent dans l'interface
}) {
  return (
    <View style={[imgc.wrap, isMain && imgc.wrapMain]}>
      {/* Vignette */}
      <View style={imgc.left}>
        <View style={imgc.thumb}>
          <Image
            source={{ uri: image.url }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
          {isMain ? (
            <View style={imgc.mainBadge}>
              <Text style={imgc.mainBadgeTxt}>⭐ Principale</Text>
            </View>
          ) : null}
        </View>
        {/* Actions déplacer / supprimer */}
        <View style={imgc.thumbActions}>
          <TouchableOpacity style={imgc.thumbBtn} onPress={onMoveUp}>
            <Text style={{ fontSize: 11 }}>↑</Text>
          </TouchableOpacity>
          <TouchableOpacity style={imgc.thumbBtn} onPress={onMoveDown}>
            <Text style={{ fontSize: 11 }}>↓</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[imgc.thumbBtn, imgc.thumbBtnRed]}
            onPress={onRemove}
          >
            <Text style={{ fontSize: 11 }}>🗑</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Métadonnées */}
      <View style={imgc.meta}>
        {/* Couleur avec swatch cliquable */}
        <View style={{ gap: 4 }}>
          <Text style={imgc.metaLabel}>🎨 Couleur (optionnel)</Text>
          {/* ✅ colorRow défini dans les styles */}
          <View style={imgc.colorRow}>
            {/* ✅ colorSwatch défini dans les styles — ouvre le picker */}
            <TouchableOpacity
              style={[
                imgc.colorSwatch,
                { backgroundColor: image.couleur_hex || "#E0E0E0" },
              ]}
              onPress={onOpenColorPicker}
              activeOpacity={0.8}
            />
            <TextInput
              style={[imgc.metaInput, { flex: 1 }]}
              value={image.couleur}
              onChangeText={(v) => onUpdateMeta("couleur", v)}
              placeholder="Ex : Rouge, Bleu marine…"
              placeholderTextColor="rgba(74,101,128,0.4)"
            />
          </View>
        </View>

        {/* Taille */}
        <View style={{ gap: 4 }}>
          <Text style={imgc.metaLabel}>📐 Taille (optionnel)</Text>
          <TextInput
            style={imgc.metaInput}
            value={image.taille}
            onChangeText={(v) => onUpdateMeta("taille", v)}
            placeholder="Ex : S, M, XL, 42…"
            placeholderTextColor="rgba(74,101,128,0.4)"
          />
        </View>
      </View>
    </View>
  );
}

const imgc = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: SURFACE,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1.5,
    borderColor: BORDER,
  },
  wrapMain: {
    borderColor: "rgba(0,193,106,.3)",
    backgroundColor: "rgba(0,193,106,.03)",
  },
  left: { gap: 6 },
  thumb: {
    width: 80,
    height: 80,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: "#E3F2FD",
    alignItems: "center",
    justifyContent: "center",
  },
  mainBadge: {
    position: "absolute",
    bottom: 4,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  mainBadgeTxt: {
    fontSize: 8,
    fontWeight: "700",
    color: WHITE,
    backgroundColor: G,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 50,
  },
  thumbActions: { flexDirection: "row", gap: 4 },
  thumbBtn: {
    flex: 1,
    paddingVertical: 5,
    backgroundColor: WHITE,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
  },
  thumbBtnRed: {
    backgroundColor: "rgba(239,68,68,.08)",
    borderColor: "rgba(239,68,68,.2)",
  },
  meta: { flex: 1, gap: 10 },
  metaLabel: {
    fontSize: 10.5,
    fontWeight: "600",
    color: SLATE,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  metaInput: {
    padding: 8,
    paddingHorizontal: 10,
    borderWidth: 1.5,
    borderColor: BORDER,
    borderRadius: 8,
    fontSize: 13,
    color: INK,
    backgroundColor: WHITE,
  },
  // ✅ NOUVEAUX STYLES ajoutés
  colorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  colorSwatch: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: BORDER,
    flexShrink: 0,
  },
});

// ─── LIVE PREVIEW CARD ────────────────────────────────────────────────────────
function LivePreview({ form }: { form: ProductForm }) {
  const catBg = CAT_BG[form.category || "autre"] || "#EEF2FF";
  const emoji = CAT_EMOJI[form.category || "autre"] || "📦";
  const firstImg = form.images[0]?.url || null;
  const disc = discountPct(form.price, form.comparePrice);

  // Pastilles couleurs des images ayant un couleur_hex
  const colorDots = form.images.filter((img) => img.couleur_hex);

  return (
    <View style={lp.card}>
      <View style={lp.header}>
        <View style={lp.liveIndicator}>
          <View style={lp.liveDot} />
          <Text style={lp.liveTxt}>Aperçu</Text>
        </View>
        <Text style={lp.headerTitle}>Votre produit</Text>
      </View>

      <View style={lp.preview}>
        <View style={lp.phone}>
          <View style={lp.phoneNotch} />
          <View style={lp.phoneScreen}>
            {/* WA Header */}
            <View style={lp.waBar}>
              <View style={lp.waAvatar}>
                <Text style={{ fontSize: 8, color: WHITE, fontWeight: "700" }}>
                  W
                </Text>
              </View>
              <View>
                <Text style={lp.waName}>Agent WAPI</Text>
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 3 }}
                >
                  <View style={lp.waOnlineDot} />
                  <Text style={lp.waStatus}>en ligne</Text>
                </View>
              </View>
            </View>

            {/* Image principale */}
            <View style={[lp.imgWrap, { backgroundColor: catBg }]}>
              {firstImg ? (
                <Image
                  source={{ uri: firstImg }}
                  style={{ width: "100%", height: "100%" }}
                  resizeMode="cover"
                />
              ) : (
                <Text style={{ fontSize: 30 }}>{emoji}</Text>
              )}
              {disc > 0 ? (
                <View style={lp.promoBadge}>
                  <Text style={lp.promoTxt}>-{disc}%</Text>
                </View>
              ) : null}
            </View>

            {/* Pastilles couleurs */}
            {colorDots.length > 1 ? (
              <View style={lp.colorDotsRow}>
                {colorDots.map((img, i) => (
                  <View
                    key={i}
                    style={[lp.colorDot, { backgroundColor: img.couleur_hex }]}
                  />
                ))}
              </View>
            ) : null}

            {/* Infos produit */}
            <View style={lp.infoBlock}>
              <Text style={lp.productName} numberOfLines={2}>
                {form.name || "Nom du produit"}
              </Text>
              <View
                style={{ flexDirection: "row", alignItems: "baseline", gap: 5 }}
              >
                <Text style={lp.price}>
                  {form.price ? fmtAmount(form.price) : "— FCFA"}
                </Text>
                {form.comparePrice &&
                parseFloat(form.comparePrice) > parseFloat(form.price) ? (
                  <Text style={lp.oldPrice}>
                    {fmtAmount(form.comparePrice)}
                  </Text>
                ) : null}
              </View>
              {form.description ? (
                <Text style={lp.desc} numberOfLines={2}>
                  {form.description}
                </Text>
              ) : null}
            </View>

            <View style={lp.ctaBtn}>
              <Text style={{ fontSize: 7, color: WHITE, fontWeight: "700" }}>
                📱 Commander via WhatsApp
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const lp = StyleSheet.create({
  card: {
    backgroundColor: WHITE,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: "rgba(0,193,106,.2)",
    marginBottom: 14,
    overflow: "hidden",
    ...SHADOW,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  headerTitle: { fontSize: 14, fontWeight: "700", color: INK },
  liveIndicator: { flexDirection: "row", alignItems: "center", gap: 5 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: G },
  liveTxt: { fontSize: 10.5, fontWeight: "700", color: G_DEEP },
  preview: { padding: 16, alignItems: "center" },
  phone: {
    width: 156,
    backgroundColor: INK,
    borderRadius: 28,
    padding: 8,
    shadowColor: "rgba(10,22,40,.4)",
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 1,
    shadowRadius: 32,
    elevation: 12,
  },
  phoneNotch: {
    width: 44,
    height: 4,
    backgroundColor: "rgba(255,255,255,.06)",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 6,
  },
  phoneScreen: {
    backgroundColor: "#ECE5DD",
    borderRadius: 22,
    overflow: "hidden",
  },
  waBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "#075E54",
    paddingHorizontal: 8,
    paddingVertical: 7,
  },
  waAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: G,
    alignItems: "center",
    justifyContent: "center",
  },
  waName: { fontSize: 8, fontWeight: "600", color: WHITE },
  waStatus: { fontSize: 7, color: "rgba(255,255,255,.6)" },
  waOnlineDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#4CE97A",
  },
  imgWrap: {
    width: "100%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  promoBadge: {
    position: "absolute",
    top: 5,
    right: 5,
    backgroundColor: G,
    borderRadius: 50,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  promoTxt: { fontSize: 8, fontWeight: "700", color: WHITE },
  colorDotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 4,
    paddingVertical: 5,
  },
  colorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,.6)",
  },
  infoBlock: { padding: 7, gap: 3 },
  productName: { fontSize: 8, fontWeight: "700", color: INK, lineHeight: 11 },
  price: { fontSize: 10, fontWeight: "700", color: G_DEEP },
  oldPrice: { fontSize: 7, color: SLATE_2, textDecorationLine: "line-through" },
  desc: { fontSize: 7, color: SLATE, lineHeight: 10 },
  ctaBtn: {
    margin: 5,
    backgroundColor: "#25D366",
    borderRadius: 7,
    paddingVertical: 6,
    alignItems: "center",
    justifyContent: "center",
  },
});

// ─── TOGGLE ───────────────────────────────────────────────────────────────────
function Toggle({
  value,
  onChange,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  const anim = useRef(new Animated.Value(value ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(anim, {
      toValue: value ? 1 : 0,
      useNativeDriver: true,
      tension: 300,
      friction: 20,
    }).start();
  }, [value]);
  return (
    <TouchableOpacity
      onPress={() => onChange(!value)}
      style={[tog.track, value && tog.trackOn]}
      activeOpacity={0.85}
    >
      <Animated.View
        style={[
          tog.thumb,
          {
            transform: [
              {
                translateX: anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [2, 18],
                }),
              },
            ],
          },
        ]}
      />
    </TouchableOpacity>
  );
}

const tog = StyleSheet.create({
  track: {
    width: 42,
    height: 24,
    borderRadius: 12,
    backgroundColor: BORDER,
    justifyContent: "center",
  },
  trackOn: { backgroundColor: G },
  thumb: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: WHITE,
    shadowColor: "rgba(0,0,0,.18)",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 3,
    elevation: 3,
  },
});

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
            {
              scale: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [0.9, 1],
              }),
            },
          ],
        },
      ]}
      pointerEvents="none"
    >
      <Text style={{ fontSize: 14 }}>{type === "success" ? "✅" : "❌"}</Text>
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

// ─── MAIN SCREEN ──────────────────────────────────────────────────────────────
export default function AddProductScreen({
  token,
  user,
  productId,
  onBack,
  onNavigate,
}: AddProductScreenProps) {
  const insets = useSafeAreaInsets();
  const isEdit = !!productId;

  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingProduct, setLoadingProduct] = useState(isEdit);
  const [showCatPicker, setShowCatPicker] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<"success" | "error">("success");

  // ✅ Index de l'image dont on édite la couleur (null = fermé)
  const [colorPickerIdx, setColorPickerIdx] = useState<number | null>(null);

  const [tagInput, setTagInput] = useState("");

  const [form, setForm] = useState<ProductForm>({
    name: "",
    description: "",
    category: "",
    subcategory: "",
    tags: [],
    price: "",
    comparePrice: "",
    stock: "",
    delivery: ["retrait", "livraison"],
    images: [],
    visible: true,
    featured: false,
    ref: "",
  });

  const [errors, setErrors] = useState({ name: "", category: "", price: "" });

  const scrollRef = useRef<ScrollView>(null);

  const authHeaders = useCallback(
    () => ({
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }),
    [token],
  );

  function showToast(msg: string, type: "success" | "error" = "success") {
    setToastMessage(msg);
    setToastType(type);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 3000);
  }

  // ── Charger produit en édition ──
  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      try {
        const res = await fetch(`${API_BASE}?action=get&id=${productId}`, {
          headers: authHeaders(),
        });
        const data = await res.json();
        if (!data.success) throw new Error(data.error || "Produit introuvable");
        const p = data.data;
        const images: ProductImage[] = (p.images || []).map((img: any) => ({
          url: img.url || "",
          couleur: img.couleur || "",
          couleur_hex: img.couleur_hex || "",
          taille: img.taille || "",
        }));
        setForm({
          name: p.nom || "",
          description: p.description || "",
          category: p.categorie || "",
          subcategory: p.sous_categorie || "",
          tags: p.tags || [],
          price: String(p.prix || ""),
          comparePrice: String(p.prix_barre || ""),
          stock: String(p.stock || ""),
          delivery: p.livraison || ["retrait", "livraison"],
          images,
          visible: Boolean(p.visible),
          featured: Boolean(p.en_vedette),
          ref: p.reference || "",
        });
      } catch (e: any) {
        showToast("Erreur chargement : " + e.message, "error");
      } finally {
        setLoadingProduct(false);
      }
    })();
  }, [productId]);

  // ── Helpers form ──
  function update<K extends keyof ProductForm>(key: K, value: ProductForm[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function toggleDelivery(v: string) {
    setForm((f) => ({
      ...f,
      delivery: f.delivery.includes(v)
        ? f.delivery.filter((d) => d !== v)
        : [...f.delivery, v],
    }));
  }

  function addTag() {
    const t = tagInput.trim().toLowerCase();
    if (t && !form.tags.includes(t) && form.tags.length < 10) {
      update("tags", [...form.tags, t]);
    }
    setTagInput("");
  }

  function removeTag(i: number) {
    update(
      "tags",
      form.tags.filter((_, idx) => idx !== i),
    );
  }

  function moveImage(i: number, dir: -1 | 1) {
    const newIdx = i + dir;
    if (newIdx < 0 || newIdx >= form.images.length) return;
    const imgs = [...form.images];
    [imgs[i], imgs[newIdx]] = [imgs[newIdx], imgs[i]];
    update("images", imgs);
  }

  function removeImage(i: number) {
    update(
      "images",
      form.images.filter((_, idx) => idx !== i),
    );
  }

  function updateImageMeta(
    i: number,
    field: keyof ProductImage,
    value: string,
  ) {
    const imgs = form.images.map((img, idx) =>
      idx === i ? { ...img, [field]: value } : img,
    );
    update("images", imgs);
  }

  // ── Upload vers le cloud AEEMCI ──
  async function uploadToAEEMCI(asset: any): Promise<string> {
    const formData = new FormData();
    formData.append("file", {
      uri: asset.uri,
      type: asset.type || "image/jpeg",
      name: asset.fileName || `photo_${Date.now()}.jpg`,
    } as any);
    formData.append("folder", "siteweb");
    formData.append("subfolder", "produits");

    const res = await fetch(CLOUD_UPLOAD_URL, {
      method: "POST",
      headers: { "X-API-Key": CLOUD_API_KEY },
      body: formData,
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.error || "Upload échoué");
    return data.url;
  }

  // ── Picker galerie + upload ──
  async function addPlaceholderImage() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      showToast("Permission galerie refusée", "error");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
      allowsMultipleSelection: true,
      selectionLimit: Math.min(3, 6 - form.images.length),
    });

    if (result.canceled || !result.assets?.length) return;

    setLoading(true);
    try {
      const uploaded: ProductImage[] = [];
      for (const asset of result.assets) {
        if ((asset.fileSize || 0) > 5 * 1024 * 1024) {
          showToast(`Image trop lourde (max 5 Mo)`, "error");
          continue;
        }
        const url = await uploadToAEEMCI({
          uri: asset.uri,
          type: asset.mimeType || "image/jpeg",
          fileName: asset.fileName || `photo_${Date.now()}.jpg`,
        });
        uploaded.push({ url, couleur: "", couleur_hex: "", taille: "" });
      }
      if (uploaded.length) {
        update("images", [...form.images, ...uploaded].slice(0, 6));
        showToast(`${uploaded.length} photo(s) ajoutée(s) ✅`);
      }
    } catch (e: any) {
      showToast("Erreur upload : " + e.message, "error");
    } finally {
      setLoading(false);
    }
  }

  // ── Validation ──
  function validate() {
    const errs = { name: "", category: "", price: "" };
    let ok = true;
    if (!form.name.trim()) {
      errs.name = "Le nom du produit est obligatoire.";
      ok = false;
    }
    if (!form.category) {
      errs.category = "Veuillez sélectionner une catégorie.";
      ok = false;
    }
    if (!form.price || parseFloat(form.price) <= 0) {
      errs.price = "Le prix doit être supérieur à 0.";
      ok = false;
    }
    setErrors(errs);
    return ok;
  }

  // ── Payload API ──
  function buildPayload(statut = "actif") {
    return {
      nom: form.name.trim(),
      description: form.description || null,
      categorie: form.category || null,
      sous_categorie: form.subcategory || null,
      tags: form.tags,
      prix: parseFloat(form.price) || null,
      prix_barre: parseFloat(form.comparePrice) || null,
      stock: parseInt(form.stock) || null,
      images: form.images.map(({ url, couleur, couleur_hex, taille }) => ({
        url,
        couleur: couleur || null,
        couleur_hex: couleur_hex || null,
        taille: taille || null,
      })),
      livraison: form.delivery,
      visible: form.visible ? 1 : 0,
      en_vedette: form.featured ? 1 : 0,
      reference: form.ref || null,
      statut,
    };
  }

  // ── Soumettre ──
  async function submit(statut: "actif" | "brouillon" = "actif") {
    if (!validate()) {
      if (errors.name || errors.category) setCurrentStep(0);
      else if (errors.price) setCurrentStep(1);
      return;
    }
    setLoading(true);
    try {
      const payload = buildPayload(statut);
      const url = isEdit
        ? `${API_BASE}?action=update&id=${productId}`
        : `${API_BASE}?action=create`;
      const method = isEdit ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Erreur serveur");

      showToast(
        statut === "brouillon"
          ? "Brouillon enregistré !"
          : isEdit
            ? "Produit mis à jour !"
            : "Produit publié avec succès !",
      );

      setTimeout(() => {
        onBack?.();
      }, 1200);
    } catch (e: any) {
      showToast("Erreur : " + e.message, "error");
    } finally {
      setLoading(false);
    }
  }

  const disc = discountPct(form.price, form.comparePrice);
  const selectedCat = CATEGORIES.find((c) => c.value === form.category);

  // ── Loading produit ──
  if (loadingProduct) {
    return (
      <View
        style={[
          styles.root,
          {
            paddingTop: insets.top,
            alignItems: "center",
            justifyContent: "center",
          },
        ]}
      >
        <ActivityIndicator size="large" color={G} />
        <Text style={{ marginTop: 12, color: SLATE, fontSize: 13 }}>
          Chargement du produit…
        </Text>
      </View>
    );
  }

  // ─── ÉTAPE 0 : Infos & Photos ─────────────────────────────────────────────
  const renderStep0 = () => (
    <>
      <SectionCard title="Informations générales" icon="📝">
        {/* Nom */}
        <Field label="Nom du produit" required error={errors.name}>
          <StyledInput
            value={form.name}
            onChangeText={(v: string) => {
              update("name", v);
              setErrors((e) => ({ ...e, name: "" }));
            }}
            placeholder="Ex : Robe kabba wax imprimé ankara"
            maxLength={80}
          />
          <Text style={styles.charCount}>{form.name.length}/80</Text>
        </Field>

        {/* Description */}
        <Field label="Description" hint="(optionnel)">
          <StyledInput
            value={form.description}
            onChangeText={(v: string) => update("description", v)}
            placeholder="Matière, taille, couleurs disponibles, entretien…"
            multiline
            numberOfLines={4}
            maxLength={500}
          />
          <Text style={styles.charCount}>{form.description.length}/500</Text>
        </Field>

        {/* Catégorie */}
        <Field label="Catégorie" required error={errors.category}>
          <TouchableOpacity
            style={[
              styles.selectBtn,
              !!selectedCat && styles.selectBtnSelected,
            ]}
            onPress={() => setShowCatPicker(true)}
          >
            <Text
              style={[
                styles.selectBtnText,
                !selectedCat && { color: "rgba(74,101,128,0.4)" },
              ]}
            >
              {selectedCat ? selectedCat.label : "Sélectionner une catégorie…"}
            </Text>
            <Text style={{ fontSize: 12, color: SLATE_2 }}>▾</Text>
          </TouchableOpacity>
        </Field>

        {/* Tags */}
        <Field label="Mots-clés" hint="(Entrée pour ajouter)">
          <View style={styles.tagsWrap}>
            {form.tags.map((tag, i) => (
              <TouchableOpacity
                key={tag}
                style={styles.tag}
                onPress={() => removeTag(i)}
              >
                <Text style={styles.tagTxt}>{tag}</Text>
                <Text style={{ fontSize: 9, color: G_DEEP }}>✕</Text>
              </TouchableOpacity>
            ))}
            <TextInput
              style={styles.tagInput}
              value={tagInput}
              onChangeText={setTagInput}
              onSubmitEditing={addTag}
              placeholder="wax, ankara…"
              placeholderTextColor="rgba(74,101,128,0.4)"
              returnKeyType="done"
            />
          </View>
        </Field>
      </SectionCard>

      {/* Photos */}
      <SectionCard
        title="Photos du produit"
        icon="📸"
        badge={`${form.images.length}/6`}
      >
        <Text style={styles.photoHint}>
          La 1re photo sera la principale. Appuie sur le swatch coloré pour
          choisir la couleur de chaque variante.
        </Text>

        {form.images.map((img, i) => (
          <ImageCard
            key={i}
            image={img}
            index={i}
            isMain={i === 0}
            onRemove={() => removeImage(i)}
            onMoveUp={() => moveImage(i, -1)}
            onMoveDown={() => moveImage(i, 1)}
            onUpdateMeta={(field, value) => updateImageMeta(i, field, value)}
            onOpenColorPicker={() => setColorPickerIdx(i)}
          />
        ))}

        {form.images.length < 6 ? (
          <TouchableOpacity
            style={[styles.uploadZone, loading && { opacity: 0.6 }]}
            onPress={addPlaceholderImage}
            disabled={loading}
          >
            <View style={styles.uploadIcon}>
              {loading ? (
                <ActivityIndicator size="small" color={G} />
              ) : (
                <Text style={{ fontSize: 24 }}>☁️</Text>
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.uploadTitle}>
                {loading
                  ? "Upload en cours…"
                  : form.images.length === 0
                    ? "Ajouter la photo principale"
                    : "Ajouter une photo"}
              </Text>
              <Text style={styles.uploadSub}>
                {loading
                  ? "Envoi vers le cloud AEEMCI"
                  : "JPG, PNG, WEBP · max 5 Mo"}
              </Text>
            </View>
            <View style={styles.cloudBadge}>
              <Text style={styles.cloudBadgeTxt}>☁️ Cloud</Text>
            </View>
          </TouchableOpacity>
        ) : (
          <View style={styles.limitMsg}>
            <Text style={{ fontSize: 12, color: SLATE_2 }}>
              ℹ️ Limite de 6 photos atteinte.
            </Text>
          </View>
        )}
      </SectionCard>
    </>
  );

  // ─── ÉTAPE 1 : Prix & Stock ───────────────────────────────────────────────
  const renderStep1 = () => (
    <>
      <SectionCard title="Prix & Stock" icon="💰">
        <View style={styles.fieldRow}>
          <View style={{ flex: 1 }}>
            <Field label="Prix" required error={errors.price}>
              <StyledInput
                value={form.price}
                onChangeText={(v: string) => {
                  update("price", v);
                  setErrors((e) => ({ ...e, price: "" }));
                }}
                placeholder="0"
                keyboardType="numeric"
                affix="FCFA"
              />
            </Field>
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Ancien prix" hint="(optionnel)">
              <StyledInput
                value={form.comparePrice}
                onChangeText={(v: string) => update("comparePrice", v)}
                placeholder="0"
                keyboardType="numeric"
                affix="FCFA"
              />
            </Field>
          </View>
        </View>

        {/* Aperçu prix */}
        {form.price ? (
          <View style={styles.pricePreview}>
            <Text style={styles.ppLabel}>Aperçu boutique</Text>
            <View
              style={{ flexDirection: "row", alignItems: "baseline", gap: 10 }}
            >
              <Text style={styles.ppMain}>{fmtAmount(form.price)}</Text>
              {form.comparePrice &&
              parseFloat(form.comparePrice) > parseFloat(form.price) ? (
                <Text style={styles.ppOld}>{fmtAmount(form.comparePrice)}</Text>
              ) : null}
              {disc > 0 ? (
                <View style={styles.ppBadge}>
                  <Text style={styles.ppBadgeTxt}>-{disc}%</Text>
                </View>
              ) : null}
            </View>
          </View>
        ) : null}

        {/* Stock */}
        <Field label="Stock disponible" hint="(optionnel)">
          <StyledInput
            value={form.stock}
            onChangeText={(v: string) => update("stock", v)}
            placeholder="Illimité"
            keyboardType="numeric"
            affix="Qté"
          />
        </Field>

        {/* Livraison */}
        <Field label="Options de livraison">
          <View style={styles.deliveryRow}>
            {DELIVERY_OPTIONS.map((opt) => {
              const active = form.delivery.includes(opt.value);
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[
                    styles.deliveryOpt,
                    active && styles.deliveryOptActive,
                  ]}
                  onPress={() => toggleDelivery(opt.value)}
                  activeOpacity={0.85}
                >
                  <Text style={{ fontSize: 16 }}>{opt.icon}</Text>
                  <Text
                    style={[styles.deliveryOptTxt, active && { color: G_DEEP }]}
                  >
                    {opt.label}
                  </Text>
                  {active ? (
                    <Text style={{ fontSize: 11, color: G }}>✓</Text>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>
        </Field>
      </SectionCard>

      <LivePreview form={form} />
    </>
  );

  // ─── ÉTAPE 2 : Options & Publication ─────────────────────────────────────
  const renderStep2 = () => (
    <>
      <SectionCard title="Statut & Visibilité" icon="🔒">
        <View style={styles.toggleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.toggleLabel}>Produit visible</Text>
            <Text style={styles.toggleSub}>
              Affiché sur votre boutique publique
            </Text>
          </View>
          <Toggle value={form.visible} onChange={(v) => update("visible", v)} />
        </View>
        <View style={[styles.toggleRow, { marginTop: 14 }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.toggleLabel}>⭐ En vedette</Text>
            <Text style={styles.toggleSub}>
              Apparaît en premier dans le catalogue
            </Text>
          </View>
          <Toggle
            value={form.featured}
            onChange={(v) => update("featured", v)}
          />
        </View>
        <View style={styles.divider} />
        <Field label="Référence interne" hint="(optionnel)">
          <StyledInput
            value={form.ref}
            onChangeText={(v: string) => update("ref", v)}
            placeholder="REF-2026-001"
          />
        </Field>
      </SectionCard>

      {/* Résumé avant publication */}
      <SectionCard title="Résumé avant publication" icon="📋">
        {[
          { lbl: "Nom", val: form.name || "—" },
          { lbl: "Catégorie", val: selectedCat?.label || "—" },
          { lbl: "Stock", val: form.stock || "Illimité" },
          {
            lbl: "Photos",
            val: `${form.images.length} photo${form.images.length > 1 ? "s" : ""}`,
          },
        ].map(({ lbl, val }) => (
          <View key={lbl} style={styles.summaryItem}>
            <Text style={styles.summaryLbl}>{lbl}</Text>
            <Text style={styles.summaryVal} numberOfLines={1}>
              {val}
            </Text>
          </View>
        ))}

        <View style={styles.summaryItem}>
          <Text style={styles.summaryLbl}>Prix</Text>
          <Text
            style={[styles.summaryVal, { color: G_DEEP, fontWeight: "700" }]}
          >
            {form.price ? fmtAmount(form.price) : "—"}
          </Text>
        </View>

        <View style={styles.summaryItem}>
          <Text style={styles.summaryLbl}>Statut</Text>
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: form.visible
                  ? "rgba(0,193,106,.1)"
                  : "rgba(10,22,40,.05)",
              },
            ]}
          >
            <Text
              style={[
                styles.statusPillTxt,
                { color: form.visible ? G_DEEP : SLATE },
              ]}
            >
              {form.visible ? "👁 Visible" : "🙈 Masqué"}
            </Text>
          </View>
        </View>
      </SectionCard>

      <LivePreview form={form} />
    </>
  );

  // ─── RENDER PRINCIPAL ─────────────────────────────────────────────────────
  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Toast */}
      <Toast visible={toastVisible} message={toastMessage} type={toastType} />

      {/* Topbar */}
      <View style={styles.topbar}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack}>
          <Text style={styles.backBtnText}>← Produits</Text>
        </TouchableOpacity>
        <Text style={styles.topbarTitle}>
          {isEdit ? "Modifier" : "Nouveau produit"}
        </Text>
        <TouchableOpacity
          style={styles.draftBtn}
          onPress={() => submit("brouillon")}
          disabled={loading}
        >
          <Text style={styles.draftBtnTxt}>Brouillon</Text>
        </TouchableOpacity>
      </View>

      {/* Stepper */}
      <StepIndicator currentStep={currentStep} onStepPress={setCurrentStep} />

      {/* Contenu scrollable */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: insets.bottom + 100 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {currentStep === 0 && renderStep0()}
          {currentStep === 1 && renderStep1()}
          {currentStep === 2 && renderStep2()}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Footer navigation */}
      <View style={[styles.footer, { paddingBottom: insets.bottom || 16 }]}>
        {currentStep > 0 ? (
          <TouchableOpacity
            style={styles.footerBtnSecondary}
            onPress={() => {
              setCurrentStep((s) => s - 1);
              scrollRef.current?.scrollTo({ y: 0, animated: true });
            }}
          >
            <Text style={styles.footerBtnSecondaryTxt}>← Précédent</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ flex: 1 }} />
        )}

        {currentStep < STEPS.length - 1 ? (
          <TouchableOpacity
            style={styles.footerBtnPrimary}
            onPress={() => {
              setCurrentStep((s) => s + 1);
              scrollRef.current?.scrollTo({ y: 0, animated: true });
            }}
          >
            <Text style={styles.footerBtnPrimaryTxt}>Suivant →</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.publishRow}>
            <TouchableOpacity
              style={[styles.footerBtnPrimary, loading && { opacity: 0.7 }]}
              onPress={() => submit("actif")}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color={WHITE} />
              ) : (
                <Text style={styles.footerBtnPrimaryTxt}>
                  {isEdit ? "✅ Mettre à jour" : "🚀 Publier le produit"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Modal catégorie */}
      <CategoryPickerModal
        visible={showCatPicker}
        selected={form.category}
        onSelect={(v) => {
          update("category", v);
          setErrors((e) => ({ ...e, category: "" }));
        }}
        onClose={() => setShowCatPicker(false)}
      />

      {/* ✅ Modal color picker — synchronisé via useEffect */}
      <ColorPickerModal
        visible={colorPickerIdx !== null}
        initialColor={
          colorPickerIdx !== null
            ? form.images[colorPickerIdx]?.couleur_hex || "#00C16A"
            : "#00C16A"
        }
        onConfirm={(hex) => {
          if (colorPickerIdx !== null) {
            updateImageMeta(colorPickerIdx, "couleur_hex", hex);
          }
        }}
        onClose={() => setColorPickerIdx(null)}
      />
    </View>
  );
}

// ─── Styles principaux ────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: SURFACE },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 0 },

  // Topbar
  topbar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 13,
    backgroundColor: WHITE,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  backBtn: { paddingVertical: 6, paddingRight: 12 },
  backBtnText: { fontSize: 14, color: SLATE, fontWeight: "500" },
  topbarTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
    color: INK,
    textAlign: "center",
  },
  draftBtn: {
    paddingVertical: 7,
    paddingHorizontal: 13,
    borderRadius: 50,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: SURFACE,
  },
  draftBtnTxt: { fontSize: 12, fontWeight: "500", color: SLATE },

  // Helpers formulaire
  charCount: {
    alignSelf: "flex-end",
    fontSize: 11,
    color: SLATE_2,
    marginTop: 2,
  },
  fieldRow: { flexDirection: "row", gap: 12 },

  // Select catégorie
  selectBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 11,
    paddingHorizontal: 13,
    borderWidth: 1.5,
    borderColor: BORDER,
    borderRadius: 10,
    backgroundColor: WHITE,
  },
  selectBtnSelected: { borderColor: G, backgroundColor: "rgba(0,193,106,.03)" },
  selectBtnText: { flex: 1, fontSize: 13.5, color: INK },

  // Tags
  tagsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 7,
    padding: 10,
    borderWidth: 1.5,
    borderColor: BORDER,
    borderRadius: 10,
    backgroundColor: WHITE,
    minHeight: 44,
  },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(0,193,106,.1)",
    borderRadius: 50,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: "rgba(0,193,106,.2)",
  },
  tagTxt: { fontSize: 12, fontWeight: "500", color: G_DEEP },
  tagInput: { fontSize: 13, color: INK, minWidth: 80, paddingVertical: 2 },

  // Photos
  photoHint: {
    fontSize: 12.5,
    color: SLATE,
    lineHeight: 18,
    fontWeight: "300",
  },
  uploadZone: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 18,
    borderRadius: 14,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: BORDER,
    backgroundColor: "rgba(0,193,106,.02)",
  },
  uploadIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: WHITE,
    borderWidth: 1.5,
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
  },
  uploadTitle: { fontSize: 14, fontWeight: "600", color: INK, marginBottom: 2 },
  uploadSub: { fontSize: 11.5, color: SLATE_2, fontWeight: "300" },
  cloudBadge: {
    backgroundColor: "rgba(0,193,106,.1)",
    borderRadius: 50,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: "rgba(0,193,106,.2)",
  },
  cloudBadgeTxt: { fontSize: 10, fontWeight: "700", color: G_DEEP },
  limitMsg: {
    padding: 12,
    backgroundColor: SURFACE,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
  },

  // Prix preview
  pricePreview: {
    backgroundColor: "rgba(0,193,106,.07)",
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(0,193,106,.15)",
  },
  ppLabel: {
    fontSize: 10.5,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.7,
    color: G_DEEP,
    marginBottom: 8,
  },
  ppMain: { fontSize: 24, fontWeight: "700", color: INK, letterSpacing: -0.5 },
  ppOld: { fontSize: 14, color: SLATE_2, textDecorationLine: "line-through" },
  ppBadge: {
    backgroundColor: G,
    borderRadius: 50,
    paddingHorizontal: 9,
    paddingVertical: 2,
  },
  ppBadgeTxt: { fontSize: 11, fontWeight: "700", color: WHITE },

  // Livraison
  deliveryRow: { gap: 8 },
  deliveryOpt: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: BORDER,
    backgroundColor: WHITE,
  },
  deliveryOptActive: { borderColor: G, backgroundColor: "rgba(0,193,106,.05)" },
  deliveryOptTxt: { flex: 1, fontSize: 13, fontWeight: "500", color: SLATE },

  // Toggles
  toggleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  toggleLabel: { fontSize: 13, fontWeight: "600", color: INK },
  toggleSub: {
    fontSize: 11.5,
    color: SLATE_2,
    fontWeight: "300",
    marginTop: 2,
  },
  divider: { height: 1, backgroundColor: BORDER },

  // Résumé
  summaryItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  summaryLbl: { fontSize: 12.5, color: SLATE_2, fontWeight: "500" },
  summaryVal: {
    fontSize: 13,
    fontWeight: "600",
    color: INK,
    maxWidth: SW * 0.55,
  },
  statusPill: { borderRadius: 50, paddingHorizontal: 10, paddingVertical: 4 },
  statusPillTxt: { fontSize: 11.5, fontWeight: "600" },

  // Footer
  footer: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: WHITE,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BORDER,
    ...SHADOW,
  },
  footerBtnSecondary: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: BORDER,
    backgroundColor: WHITE,
    alignItems: "center",
  },
  footerBtnSecondaryTxt: { fontSize: 13.5, fontWeight: "500", color: SLATE },
  footerBtnPrimary: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: G,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: G,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
    flexDirection: "row",
    gap: 8,
  },
  footerBtnPrimaryTxt: { fontSize: 13.5, fontWeight: "700", color: WHITE },
  publishRow: { flex: 1, flexDirection: "row" },
});
