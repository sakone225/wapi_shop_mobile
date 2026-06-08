/**
 * WapiShop — PersonnaliserScreen.tsx
 * src/screens/PersonnaliserScreen.tsx
 *
 * Page de personnalisation de la boutique (version mobile)
 * Inspirée de la version web + cohérente avec DashboardScreen & ProductsScreen
 */

import React, { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Animated,
    Dimensions,
    Image,
    Linking,
    Modal,
    Platform,
    RefreshControl,
    ScrollView,
    StatusBar,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// ─── Config ───────────────────────────────────────────────────────────────────
const API_BASE = "https://aliadjame.com/api_what/route";
const API_PERSO = `${API_BASE}/personnalisation/index.php`;
const { width: SW } = Dimensions.get("window");

// ─── Tokens ───────────────────────────────────────────────────────────────────
const G = "#1EB980";
const G_DEEP = "#0F6E50";
const G_PALE = "#E1F5EE";
const G_MID = "#9FE1CB";
const INK = "#0D1F1A";
const INK_2 = "#1A2E26";
const MUTED = "#5A7A6E";
const SURFACE = "#F5FBF8";
const WHITE = "#FFFFFF";
const BORDER = "rgba(13,31,26,0.09)";
const BORDER_MED = "rgba(13,31,26,0.16)";
const ORANGE = "#E8531A";
const ORANGE_PALE = "#FDF0E8";
const GOLD = "#C68B3A";
const GOLD_PALE = "#FDF4E8";
const RED = "#C62828";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Form {
  nom_boutique: string;
  categorie: string;
  description: string;
  ville: string;
  instagram: string;
  email: string;
  devise: string;
  whatsapp: string;
  telephone2: string;
  adresse: string;
  jours_ouverture: string;
  horaires: string;
  couleur: string;
  paiements: string[];
  options: {
    afficher_avis: boolean;
    afficher_stock: boolean;
    badge_promo: boolean;
    mode_maintenance: boolean;
  };
}

interface PersonnaliserScreenProps {
  token?: string;
  user?: any;
  onBack?: () => void;
  onNavigate?: (screen: string) => void;
}

// ─── Constantes ───────────────────────────────────────────────────────────────
const TABS = [
  { id: "apparence", icon: "🎨", label: "Apparence" },
  { id: "infos", icon: "🏪", label: "Infos" },
  { id: "contacts", icon: "📱", label: "Contacts" },
  { id: "paiements", icon: "💳", label: "Paiements" },
  { id: "whatsapp", icon: "💬", label: "WhatsApp" },
];

const COLOR_SWATCHES = [
  "#1EB980",
  "#E8531A",
  "#C68B3A",
  "#2E7D32",
  "#1565C0",
  "#7B1FA2",
  "#C62828",
  "#37474F",
];

const PAYMENT_OPTIONS = [
  {
    value: "wave",
    label: "Wave",
    icon: "📱",
    bg: "#E8F0FE",
    hint: "Paiement Wave CI",
    apiInfo: "Obtenez votre clé sur business.wave.com",
  },
  {
    value: "orange_money",
    label: "Orange Money",
    icon: "🟠",
    bg: "#FFF3E0",
    hint: "Orange Money CI/ML",
    apiInfo: "API disponible sur developer.orange.com",
  },
  {
    value: "mtn_momo",
    label: "MTN MoMo",
    icon: "🟡",
    bg: "#FFFDE7",
    hint: "MTN Mobile Money",
    apiInfo: "API sur momodeveloper.mtn.com",
  },
  {
    value: "moov_money",
    label: "Moov Money",
    icon: "🔵",
    bg: "#E3F2FD",
    hint: "Moov Money Flooz",
    apiInfo: "Contactez Moov pour les accès API",
  },
  {
    value: "especes",
    label: "Espèces",
    icon: "💵",
    bg: "#E8F5E9",
    hint: "Paiement à la livraison",
    apiInfo: "Aucune configuration API requise",
  },
];

const DISPLAY_OPTIONS = [
  {
    key: "afficher_avis" as const,
    label: "Afficher les avis clients",
    hint: "Les notes et commentaires sont visibles",
  },
  {
    key: "afficher_stock" as const,
    label: "Afficher le stock disponible",
    hint: 'Clients voient "En stock" ou "Épuisé"',
  },
  {
    key: "badge_promo" as const,
    label: "Mode promotion automatique",
    hint: 'Badge "Promo" sur les articles en réduction',
  },
  {
    key: "mode_maintenance" as const,
    label: "Boutique en maintenance",
    hint: "La boutique sera invisible pour les clients",
  },
];

const CATEGORIES = [
  { value: "mode", label: "👗 Mode & Vêtements" },
  { value: "wax", label: "🧣 Pagnes & Tissus Wax" },
  { value: "beaute", label: "💄 Beauté & Cosmétiques" },
  { value: "alimentation", label: "🍽️ Alimentation" },
  { value: "electronique", label: "📱 Électronique" },
  { value: "bijoux", label: "💍 Bijoux & Accessoires" },
  { value: "maison", label: "🏠 Maison & Déco" },
  { value: "artisanat", label: "🎨 Artisanat" },
  { value: "chaussures", label: "👠 Chaussures" },
  { value: "autre", label: "📦 Autre" },
];

const JOURS_OPTIONS = [
  { value: "lun-sam", label: "Lun - Sam" },
  { value: "lun-ven", label: "Lun - Ven" },
  { value: "lun-dim", label: "Lun - Dim" },
  { value: "rdv", label: "Sur rendez-vous" },
];

const JEKO_OPERATORS = [
  { name: "Wave", icon: "📱", bg: "#EBF3FE" },
  { name: "Orange Money", icon: "🟠", bg: "#FFF3E0" },
  { name: "MTN MoMo", icon: "🟡", bg: "#FFFDE7" },
  { name: "Moov Money", icon: "🔵", bg: "#E3F2FD" },
];

const DEFAULT_FORM: Form = {
  nom_boutique: "",
  categorie: "mode",
  description: "",
  ville: "",
  instagram: "",
  email: "",
  devise: "FCFA",
  whatsapp: "",
  telephone2: "",
  adresse: "",
  jours_ouverture: "lun-sam",
  horaires: "08h - 20h",
  couleur: G,
  paiements: ["wave", "especes"],
  options: {
    afficher_avis: true,
    afficher_stock: true,
    badge_promo: false,
    mode_maintenance: false,
  },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function slugify(str: string) {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionCard({
  icon,
  title,
  sub,
  badge,
  badgeColor,
  children,
  style,
}: {
  icon: string;
  title: string;
  sub?: string;
  badge?: string;
  badgeColor?: string;
  children: React.ReactNode;
  style?: any;
}) {
  return (
    <View style={[styles.card, style]}>
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderLeft}>
          <Text style={styles.cardIcon}>{icon}</Text>
          <View>
            <Text style={styles.cardTitle}>{title}</Text>
            {sub ? <Text style={styles.cardSub}>{sub}</Text> : null}
          </View>
        </View>
        {badge ? (
          <View
            style={[
              styles.badge,
              {
                backgroundColor:
                  badgeColor === "orange"
                    ? ORANGE_PALE
                    : badgeColor === "gold"
                      ? GOLD_PALE
                      : G_PALE,
              },
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                {
                  color:
                    badgeColor === "orange"
                      ? ORANGE
                      : badgeColor === "gold"
                        ? GOLD
                        : G_DEEP,
                },
              ]}
            >
              {badge}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={styles.cardBody}>{children}</View>
    </View>
  );
}

function FieldGroup({
  label,
  hint,
  required,
  children,
  full,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
  full?: boolean;
}) {
  return (
    <View style={[styles.fieldGroup, full && { width: "100%" }]}>
      <Text style={styles.fieldLabel}>
        {label}
        {required ? <Text style={{ color: G_DEEP }}> *</Text> : null}
        {hint ? <Text style={styles.fieldHint}>{"  " + hint}</Text> : null}
      </Text>
      {children}
    </View>
  );
}

function StyledInput({
  value,
  onChangeText,
  placeholder,
  multiline,
  numberOfLines,
  keyboardType,
  style,
}: {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
  numberOfLines?: number;
  keyboardType?: any;
  style?: any;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      style={[
        styles.input,
        multiline && styles.inputMulti,
        focused && styles.inputFocused,
        style,
      ]}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor="rgba(90,122,110,0.38)"
      multiline={multiline}
      numberOfLines={numberOfLines}
      keyboardType={keyboardType}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    />
  );
}

function SelectPicker({
  value,
  options,
  onChange,
  label,
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  return (
    <>
      <TouchableOpacity
        style={styles.selectBtn}
        onPress={() => setOpen(true)}
        activeOpacity={0.85}
      >
        <Text style={styles.selectBtnText}>
          {selected?.label || (label ?? "Sélectionner")}
        </Text>
        <Text style={styles.selectArrow}>▾</Text>
      </TouchableOpacity>
      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <TouchableOpacity
          style={styles.pickerOverlay}
          onPress={() => setOpen(false)}
          activeOpacity={1}
        >
          <View style={styles.pickerSheet}>
            <View style={styles.pickerHandle} />
            <Text style={styles.pickerTitle}>{label ?? "Choisir"}</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              {options.map((opt) => (
                <TouchableOpacity
                  key={opt.value}
                  style={[
                    styles.pickerItem,
                    opt.value === value && styles.pickerItemActive,
                  ]}
                  onPress={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.pickerItemText,
                      opt.value === value && { color: G, fontWeight: "700" },
                    ]}
                  >
                    {opt.label}
                  </Text>
                  {opt.value === value ? (
                    <Text style={{ color: G, fontSize: 16 }}>✓</Text>
                  ) : null}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

// ─── MAIN SCREEN ──────────────────────────────────────────────────────────────
export default function PersonnaliserScreen({
  token,
  user: propUser,
  onBack,
  onNavigate,
}: PersonnaliserScreenProps) {
  const insets = useSafeAreaInsets();

  // ── State ──────────────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState("apparence");
  const [form, setForm] = useState<Form>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [apiError, setApiError] = useState("");
  const [toastMsg, setToastMsg] = useState("");
  const [toastType, setToastType] = useState<"success" | "error">("success");
  const [user, setUser] = useState(propUser || null);

  // Banner / Logo
  const [bannerPreview, setBannerPreview] = useState<string>("");
  const [logoPreview, setLogoPreview] = useState<string>("");

  // Paiements
  const [paymentConfig, setPaymentConfig] = useState<Record<string, any>>({});
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<any>(null);
  const [paymentConfigForm, setPaymentConfigForm] = useState({
    nom: "",
    api_key: "",
    merchant_id: "",
  });

  // Jeko
  const [showJekoModal, setShowJekoModal] = useState(false);
  const [showJekoSuccess, setShowJekoSuccess] = useState(false);
  const [jekoConnected, setJekoConnected] = useState(false);
  const [jekoLoading, setJekoLoading] = useState(false);
  const [jekoForm, setJekoForm] = useState({
    prenom: "",
    nom: "",
    telephone: "",
    sexe: "M",
    nom_boutique: "",
    categorie: "retail",
    activite: "retail",
    ville: "abidjan",
    commune: "cocody",
  });

  // WhatsApp
  const [waConnectionType, setWaConnectionType] = useState<
    "simple" | "agent_ia"
  >("simple");
  const [waLoading, setWaLoading] = useState(false);
  const [waSubmitted, setWaSubmitted] = useState(false);
  const [waConnected, setWaConnected] = useState(false);
  const [waStatus, setWaStatus] = useState({
    phone_number: "",
    display_name: "",
  });
  const [waForm, setWaForm] = useState({
    numero: "",
    display_name: "",
    contact_agent: "",
    nom_contact: "",
    nom_agent_ia: "",
  });

  // Toast animation
  const toastAnim = useRef(new Animated.Value(0)).current;
  const scrollY = useRef(new Animated.Value(0)).current;

  // ── Auth helpers ───────────────────────────────────────────────────────────
  function authHeaders() {
    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  async function apiFetch(qs: string, opts: any = {}) {
    const res = await fetch(`${API_PERSO}${qs}`, {
      ...opts,
      headers: { ...authHeaders(), ...opts.headers },
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || "Erreur API");
    return data;
  }

  // ── Toast ──────────────────────────────────────────────────────────────────
  function showToast(msg: string, type: "success" | "error" = "success") {
    setToastMsg(msg);
    setToastType(type);
    Animated.sequence([
      Animated.timing(toastAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.delay(2800),
      Animated.timing(toastAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => setToastMsg(""));
  }

  // ── Load settings ──────────────────────────────────────────────────────────
  async function loadSettings(silent = false) {
    if (!silent) setLoading(true);
    setApiError("");
    try {
      const { data } = await apiFetch("?action=settings");
      setForm((f) => ({
        ...f,
        nom_boutique: data.nom_boutique ?? "",
        description: data.description ?? "",
        categorie: data.categorie ?? "mode",
        ville: data.ville ?? "",
        instagram: data.instagram ?? "",
        email: data.email ?? "",
        devise: data.devise ?? "FCFA",
        whatsapp: data.whatsapp ?? "",
        telephone2: data.telephone2 ?? "",
        adresse: data.adresse ?? "",
        jours_ouverture: data.jours_ouverture ?? "lun-sam",
        horaires: data.horaires ?? "08h - 20h",
        couleur: data.couleur ?? G,
        options: {
          afficher_avis: data.options?.afficher_avis ?? true,
          afficher_stock: data.options?.afficher_stock ?? true,
          badge_promo: data.options?.badge_promo ?? false,
          mode_maintenance: data.options?.mode_maintenance ?? false,
        },
      }));
      if (data.logo_url) setLogoPreview(data.logo_url);
      if (data.banner_url) setBannerPreview(data.banner_url);
    } catch (e: any) {
      setApiError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  async function loadWAStatus() {
    try {
      const r = await apiFetch("?action=wa_status");
      if (r.success && r.data?.connected) {
        setWaConnected(true);
        setWaStatus(r.data);
      }
    } catch {}
  }

  async function loadJekoStatus() {
    try {
      const r = await apiFetch("?action=jeko_status");
      if (r.success && r.data?.connected) setJekoConnected(true);
    } catch {}
  }

  useEffect(() => {
    loadSettings();
    loadWAStatus();
    loadJekoStatus();
  }, [token]);

  // ── Save ───────────────────────────────────────────────────────────────────
  async function saveAll() {
    if (saving) return;
    setSaving(true);
    setApiError("");
    try {
      await apiFetch("?action=save_settings", {
        method: "PUT",
        body: JSON.stringify(form),
      });
      showToast("Modifications enregistrées !", "success");
    } catch (e: any) {
      showToast(e.message, "error");
      setApiError(e.message);
    } finally {
      setSaving(false);
    }
  }

  // ── Payment helpers ────────────────────────────────────────────────────────
  function togglePayment(val: string) {
    setForm((f) => ({
      ...f,
      paiements: f.paiements.includes(val)
        ? f.paiements.filter((p) => p !== val)
        : [...f.paiements, val],
    }));
  }

  function openPaymentConfig(p: any) {
    setSelectedPayment(p);
    const existing = paymentConfig[p.value] || {};
    setPaymentConfigForm({
      nom: existing.nom || p.label,
      api_key: existing.api_key || "",
      merchant_id: existing.merchant_id || "",
    });
    setShowPaymentModal(true);
  }

  function savePaymentConfig() {
    if (!paymentConfigForm.api_key && selectedPayment?.value !== "especes") {
      showToast("Veuillez entrer une clé API", "error");
      return;
    }
    setPaymentConfig((pc) => ({
      ...pc,
      [selectedPayment.value]: { ...paymentConfigForm, configured: true },
    }));
    setShowPaymentModal(false);
    showToast(`${selectedPayment.label} configuré !`, "success");
  }

  // ── WhatsApp simple ────────────────────────────────────────────────────────
  async function submitWASimple() {
    if (!waForm.numero || !waForm.display_name) {
      showToast("Remplissez le numéro et le nom de boutique", "error");
      return;
    }
    setWaLoading(true);
    try {
      await apiFetch("?action=wa_business_request", {
        method: "POST",
        body: JSON.stringify({ ...waForm, type_connexion: "simple" }),
      });
      setWaSubmitted(true);
      showToast("WhatsApp connecté avec succès !", "success");
    } catch (e: any) {
      showToast(e.message, "error");
    } finally {
      setWaLoading(false);
    }
  }

  async function disconnectWhatsApp() {
    Alert.alert(
      "Déconnecter WhatsApp",
      "Voulez-vous vraiment déconnecter WhatsApp Business ?",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Déconnecter",
          style: "destructive",
          onPress: async () => {
            try {
              await apiFetch("?action=wa_disconnect", { method: "POST" });
              setWaConnected(false);
              setWaSubmitted(false);
              setWaStatus({ phone_number: "", display_name: "" });
              showToast("WhatsApp déconnecté", "success");
            } catch (e: any) {
              showToast(e.message, "error");
            }
          },
        },
      ],
    );
  }

  // ── Jeko ───────────────────────────────────────────────────────────────────
  async function createJekoAccount() {
    const { prenom, nom, telephone, nom_boutique } = jekoForm;
    if (!prenom || !nom || !telephone || !nom_boutique) {
      showToast("Remplissez tous les champs obligatoires", "error");
      return;
    }
    const cleanPhone = telephone.replace(/\s/g, "");
    if (!cleanPhone.match(/^\+225\d{10}$/)) {
      showToast("Format invalide. Utilisez +225 XX XX XX XX XX", "error");
      return;
    }
    setJekoLoading(true);
    try {
      await apiFetch("?action=jeko_create_account", {
        method: "POST",
        body: JSON.stringify({
          owner: {
            phone: cleanPhone,
            firstName: prenom,
            lastName: nom,
            sex: jekoForm.sexe,
          },
          business: {
            name: nom_boutique,
            category: jekoForm.categorie,
            categoryActivity: jekoForm.activite,
            city: jekoForm.ville,
            municipality: jekoForm.commune,
          },
        }),
      });
      setJekoConnected(true);
      setShowJekoModal(false);
      setShowJekoSuccess(true);
      showToast("Compte Jeko créé ! Finalisez sur l'app.", "success");
    } catch (e: any) {
      showToast(e.message || "Erreur création compte Jeko", "error");
    } finally {
      setJekoLoading(false);
    }
  }

  // ── Update form ────────────────────────────────────────────────────────────
  function setFormField(key: keyof Form, val: any) {
    setForm((f) => ({ ...f, [key]: val }));
  }
  function setOption(key: keyof Form["options"], val: boolean) {
    setForm((f) => ({ ...f, options: { ...f.options, [key]: val } }));
  }

  // ── Render tabs ────────────────────────────────────────────────────────────
  const headerBg = scrollY.interpolate({
    inputRange: [0, 60],
    outputRange: ["rgba(245,251,248,0)", "rgba(245,251,248,0.98)"],
    extrapolate: "clamp",
  });

  if (loading) {
    return (
      <View style={[styles.loadingWrap, { paddingTop: insets.top }]}>
        <StatusBar barStyle="dark-content" />
        <ActivityIndicator size="large" color={G} />
        <Text style={styles.loadingText}>Chargement…</Text>
      </View>
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* ── Sticky header ── */}
      <Animated.View style={[styles.stickyTop, { backgroundColor: headerBg }]}>
        <View style={styles.topbar}>
          <TouchableOpacity style={styles.backBtn} onPress={onBack}>
            <Text style={styles.backBtnText}>←</Text>
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.topbarTitle}>Personnalisation</Text>
          </View>
          <TouchableOpacity
            style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
            onPress={saveAll}
            disabled={saving}
          >
            <Text style={styles.saveBtnText}>
              {saving ? "Sauvegarde…" : "✓ Enregistrer"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tabs scroll */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.tabsScroll}
          contentContainerStyle={styles.tabsContent}
        >
          {TABS.map((tab) => (
            <TouchableOpacity
              key={tab.id}
              style={[
                styles.tabBtn,
                activeTab === tab.id && styles.tabBtnActive,
              ]}
              onPress={() => setActiveTab(tab.id)}
            >
              <Text style={styles.tabBtnIcon}>{tab.icon}</Text>
              <Text
                style={[
                  styles.tabBtnLabel,
                  activeTab === tab.id && styles.tabBtnLabelActive,
                ]}
              >
                {tab.label}
              </Text>
              {activeTab === tab.id && <View style={styles.tabUnderline} />}
            </TouchableOpacity>
          ))}
        </ScrollView>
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
          { useNativeDriver: false },
        )}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadSettings(true);
            }}
            tintColor={G}
          />
        }
      >
        {/* ── Error banner ── */}
        {!!apiError && (
          <View style={styles.errBanner}>
            <Text style={styles.errText}>{"⚠️ " + apiError}</Text>
            <TouchableOpacity onPress={() => setApiError("")}>
              <Text style={styles.errClose}>✕</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ════════════════════════════════
             TAB: APPARENCE
        ════════════════════════════════ */}
        {activeTab === "apparence" && (
          <>
            {/* Bannière */}
            <SectionCard
              icon="🎨"
              title="Apparence de la boutique"
              sub="Bannière, logo et couleur principale"
              badge="Visible par vos clients"
              badgeColor="orange"
            >
              {/* Bannière */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>
                  Bannière de couverture
                  <Text style={styles.fieldHint}> 1200×400 px recommandé</Text>
                </Text>
                <TouchableOpacity
                  style={styles.bannerWrap}
                  activeOpacity={0.85}
                >
                  {bannerPreview ? (
                    <Image
                      source={{ uri: bannerPreview }}
                      style={styles.bannerImg}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.bannerPlaceholder}>
                      <Text style={{ fontSize: 36, opacity: 0.35 }}>🖼️</Text>
                      <Text style={styles.bannerPlaceholderText}>
                        Cliquez pour ajouter une bannière
                      </Text>
                      <Text style={styles.bannerPlaceholderSub}>
                        JPG, PNG ou WEBP - max 5 Mo
                      </Text>
                    </View>
                  )}
                  <View style={styles.bannerOverlay}>
                    <Text
                      style={{ color: WHITE, fontSize: 13, fontWeight: "600" }}
                    >
                      📤 Changer la bannière
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>

              {/* Logo */}
              <View style={styles.logoSection}>
                <TouchableOpacity style={styles.logoThumb} activeOpacity={0.85}>
                  {logoPreview ? (
                    <Image
                      source={{ uri: logoPreview }}
                      style={styles.logoImg}
                      resizeMode="cover"
                    />
                  ) : (
                    <Text style={{ fontSize: 28 }}>🛍️</Text>
                  )}
                  <View style={styles.logoOverlay}>
                    <Text style={{ fontSize: 12, color: WHITE }}>📤</Text>
                  </View>
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                  <Text style={styles.logoInfoTitle}>Logo de la boutique</Text>
                  <Text style={styles.logoInfoHint}>
                    Carré 200×200 px min. PNG avec fond transparent recommandé.
                  </Text>
                  <TouchableOpacity style={styles.btnOutline}>
                    <Text style={styles.btnOutlineText}>Changer le logo</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Couleur principale */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Couleur principale</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.colorRow}
                >
                  {COLOR_SWATCHES.map((c) => (
                    <TouchableOpacity
                      key={c}
                      style={[
                        styles.colorSwatch,
                        { backgroundColor: c },
                        form.couleur === c && styles.colorSwatchSelected,
                      ]}
                      onPress={() => setFormField("couleur", c)}
                    >
                      {form.couleur === c ? (
                        <Text
                          style={{
                            color: WHITE,
                            fontSize: 10,
                            fontWeight: "800",
                          }}
                        >
                          ✓
                        </Text>
                      ) : null}
                    </TouchableOpacity>
                  ))}
                  <View
                    style={[
                      styles.colorSwatch,
                      {
                        backgroundColor: form.couleur,
                        borderWidth: 2,
                        borderColor: BORDER_MED,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 10 }}>🎨</Text>
                  </View>
                </ScrollView>
                <View style={styles.colorHexRow}>
                  <View
                    style={[
                      styles.colorHexPreview,
                      { backgroundColor: form.couleur },
                    ]}
                  />
                  <Text style={styles.colorHex}>{form.couleur}</Text>
                </View>
              </View>
            </SectionCard>

            {/* Options d'affichage */}
            <SectionCard
              icon="⚙️"
              title="Options d'affichage"
              sub="Ce qui est visible sur votre boutique publique"
              style={{ marginTop: 16 }}
            >
              {DISPLAY_OPTIONS.map((opt, idx) => (
                <View
                  key={opt.key}
                  style={[
                    styles.toggleRow,
                    idx === DISPLAY_OPTIONS.length - 1 && {
                      borderBottomWidth: 0,
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.toggleRowLabel}>{opt.label}</Text>
                    <Text style={styles.toggleRowHint}>{opt.hint}</Text>
                  </View>
                  <Switch
                    value={form.options[opt.key]}
                    onValueChange={(v) => setOption(opt.key, v)}
                    trackColor={{ false: "#D1D5DB", true: G }}
                    thumbColor={WHITE}
                  />
                </View>
              ))}
            </SectionCard>
          </>
        )}

        {/* ════════════════════════════════
             TAB: INFOS
        ════════════════════════════════ */}
        {activeTab === "infos" && (
          <SectionCard
            icon="🏪"
            title="Informations de la boutique"
            sub="Nom, catégorie, description et réseaux"
          >
            <FieldGroup label="Nom de la boutique" required>
              <StyledInput
                value={form.nom_boutique}
                onChangeText={(v) => setFormField("nom_boutique", v)}
                placeholder="Ex: Boutique Awa Mode"
              />
              {form.nom_boutique ? (
                <View style={styles.slugPreview}>
                  <Text style={styles.slugPreviewText}>
                    🔗 wapishop.ci/
                    <Text style={{ fontWeight: "700" }}>
                      {slugify(form.nom_boutique)}
                    </Text>
                  </Text>
                </View>
              ) : null}
            </FieldGroup>

            <FieldGroup label="Catégorie">
              <SelectPicker
                value={form.categorie}
                options={CATEGORIES}
                onChange={(v) => setFormField("categorie", v)}
                label="Catégorie"
              />
            </FieldGroup>

            <FieldGroup label="Description" hint="visible sur la page boutique">
              <StyledInput
                value={form.description}
                onChangeText={(v) => setFormField("description", v)}
                placeholder="Décrivez votre boutique en quelques mots…"
                multiline
                numberOfLines={4}
              />
              <Text style={styles.charCount}>
                {(form.description?.length || 0) + " / 300"}
              </Text>
            </FieldGroup>

            <FieldGroup label="Ville / Zone">
              <StyledInput
                value={form.ville}
                onChangeText={(v) => setFormField("ville", v)}
                placeholder="Ex: Abidjan, Cocody"
              />
            </FieldGroup>

            <FieldGroup label="Instagram" hint="optionnel">
              <StyledInput
                value={form.instagram}
                onChangeText={(v) => setFormField("instagram", v)}
                placeholder="@votre_compte"
              />
            </FieldGroup>
          </SectionCard>
        )}

        {/* ════════════════════════════════
             TAB: CONTACTS
        ════════════════════════════════ */}
        {activeTab === "contacts" && (
          <SectionCard
            icon="📱"
            title="Contacts & Horaires"
            sub="Affichés sur votre page boutique publique"
            badge="Publics"
            badgeColor="green"
          >
            <FieldGroup label="Numéro WhatsApp principal" required>
              <StyledInput
                value={form.whatsapp}
                onChangeText={(v) => setFormField("whatsapp", v)}
                placeholder="+225 07 XX XX XX XX"
                keyboardType="phone-pad"
              />
            </FieldGroup>

            <FieldGroup label="Téléphone secondaire" hint="optionnel">
              <StyledInput
                value={form.telephone2}
                onChangeText={(v) => setFormField("telephone2", v)}
                placeholder="+225 05 XX XX XX XX"
                keyboardType="phone-pad"
              />
            </FieldGroup>

            <FieldGroup label="Adresse physique" hint="optionnel">
              <StyledInput
                value={form.adresse}
                onChangeText={(v) => setFormField("adresse", v)}
                placeholder="Ex: Cocody Angré, près du supermarché…"
              />
            </FieldGroup>

            <FieldGroup label="Jours d'ouverture">
              <SelectPicker
                value={form.jours_ouverture}
                options={JOURS_OPTIONS}
                onChange={(v) => setFormField("jours_ouverture", v)}
                label="Jours d'ouverture"
              />
            </FieldGroup>

            <FieldGroup label="Horaires">
              <StyledInput
                value={form.horaires}
                onChangeText={(v) => setFormField("horaires", v)}
                placeholder="Ex: 09h - 19h"
              />
            </FieldGroup>
          </SectionCard>
        )}

        {/* ════════════════════════════════
             TAB: PAIEMENTS
        ════════════════════════════════ */}
        {activeTab === "paiements" && (
          <>
            {/* Jeko Card */}
            <View style={styles.jekoCard}>
              <View style={styles.jekoKente} />
              <View style={styles.jekoBadgeRow}>
                <View style={styles.jekoRecoLabel}>
                  <Text style={styles.jekoRecoText}>Recommandé</Text>
                </View>
              </View>
              <View style={styles.jekoContent}>
                <View style={styles.jekoIconBox}>
                  <Text style={{ fontSize: 22 }}>💳</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.jekoTitle}>Créer un compte Jeko</Text>
                  <Text style={styles.jekoDesc}>
                    Recevez{" "}
                    <Text
                      style={{
                        color: "rgba(255,255,255,.8)",
                        fontWeight: "700",
                      }}
                    >
                      tous vos paiements en un seul endroit
                    </Text>{" "}
                    — Wave, Orange Money, MTN MoMo, Moov Money.
                  </Text>
                  <View style={styles.jekoOps}>
                    {JEKO_OPERATORS.map((op) => (
                      <View
                        key={op.name}
                        style={[styles.jekoOpChip, { backgroundColor: op.bg }]}
                      >
                        <Text style={{ fontSize: 10 }}>{op.icon}</Text>
                        <Text style={styles.jekoOpText}>{op.name}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
              <View style={styles.jekoFooter}>
                <View>
                  <Text style={styles.jekoPriceVal}>
                    0{" "}
                    <Text
                      style={{ fontSize: 14, color: "rgba(255,255,255,.5)" }}
                    >
                      FCFA
                    </Text>
                  </Text>
                  <Text style={styles.jekoPriceSub}>frais de création</Text>
                </View>
                {!jekoConnected ? (
                  <TouchableOpacity
                    style={styles.btnJeko}
                    onPress={() => setShowJekoModal(true)}
                  >
                    <Text style={styles.btnJekoText}>
                      Créer mon compte Jeko →
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.jekoConnectedChip}>
                    <Text style={{ color: G, fontSize: 13, fontWeight: "600" }}>
                      ✓ Compte connecté
                    </Text>
                  </View>
                )}
              </View>
            </View>

            {/* Jeko Success */}
            {showJekoSuccess && (
              <View style={[styles.card, styles.jekoSuccessCard]}>
                <View style={styles.jekoSuccessHeader}>
                  <Text style={{ fontSize: 28 }}>✅</Text>
                  <View>
                    <Text style={styles.jekoSuccessTitle}>
                      Compte Jeko créé !
                    </Text>
                    <Text style={styles.jekoSuccessSub}>
                      Numéro : {jekoForm.telephone}
                    </Text>
                  </View>
                </View>
                <Text style={styles.jekoSuccessStep}>
                  ⚠️ Finalisez votre inscription sur l'app{" "}
                  <Text style={{ fontWeight: "700" }}>Jeko Business</Text> pour
                  commencer à recevoir des paiements.
                </Text>
                <View style={styles.jekoSuccessLinks}>
                  <TouchableOpacity
                    style={styles.btnOutline}
                    onPress={() =>
                      Linking.openURL(
                        "https://play.google.com/store/apps/details?id=com.jeko.business",
                      )
                    }
                  >
                    <Text style={styles.btnOutlineText}>📱 Play Store</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.btnOutline}
                    onPress={() =>
                      Linking.openURL(
                        "https://apps.apple.com/es/app/jeko-business/id6741108181",
                      )
                    }
                  >
                    <Text style={styles.btnOutlineText}>🍎 App Store</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Moyens de paiement */}
            <SectionCard
              icon="💳"
              title="Moyens de paiement acceptés"
              sub="Configurez chaque méthode"
              style={{ marginTop: 16 }}
            >
              {PAYMENT_OPTIONS.map((p, idx) => {
                const isActive = form.paiements.includes(p.value);
                const isConfigured = paymentConfig[p.value]?.configured;
                return (
                  <View
                    key={p.value}
                    style={[
                      styles.paymentRow,
                      idx === PAYMENT_OPTIONS.length - 1 && {
                        borderBottomWidth: 0,
                      },
                    ]}
                  >
                    <TouchableOpacity
                      style={styles.paymentRowLeft}
                      onPress={() => togglePayment(p.value)}
                      activeOpacity={0.8}
                    >
                      <View
                        style={[styles.paymentIcon, { backgroundColor: p.bg }]}
                      >
                        <Text style={{ fontSize: 18 }}>{p.icon}</Text>
                      </View>
                      <View>
                        <Text style={styles.paymentName}>{p.label}</Text>
                        <Text style={styles.paymentHint}>{p.hint}</Text>
                      </View>
                    </TouchableOpacity>
                    <View style={styles.paymentRight}>
                      <Switch
                        value={isActive}
                        onValueChange={() => togglePayment(p.value)}
                        trackColor={{ false: "#D1D5DB", true: G }}
                        thumbColor={WHITE}
                      />
                      {isActive ? (
                        <TouchableOpacity
                          style={[
                            styles.configBtn,
                            isConfigured && styles.configBtnDone,
                          ]}
                          onPress={() => openPaymentConfig(p)}
                        >
                          <Text
                            style={[
                              styles.configBtnText,
                              isConfigured && { color: G_DEEP },
                            ]}
                          >
                            {isConfigured ? "✓ Configuré" : "⚙ Config"}
                          </Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </SectionCard>
          </>
        )}

        {/* ════════════════════════════════
             TAB: WHATSAPP
        ════════════════════════════════ */}
        {activeTab === "whatsapp" && (
          <>
            {/* Hero */}
            <View style={styles.waHero}>
              <View style={styles.waHeroGlow} />
              <View style={styles.waHeroIconBox}>
                <Text style={{ fontSize: 28 }}>💬</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.waHeroTitle}>Connectez votre WhatsApp</Text>
                <Text style={styles.waHeroDesc}>
                  Recevez les commandes de vos clients directement sur WhatsApp.
                </Text>
              </View>
            </View>

            {/* Statut si connecté */}
            {waConnected && (
              <View style={[styles.card, styles.waStatusCard]}>
                <View style={styles.waStatusRow}>
                  <View style={styles.waStatusDotActive} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.waStatusTitle}>
                      WhatsApp Business connecté
                    </Text>
                    <Text style={styles.waStatusInfo}>
                      {waStatus.phone_number} · {waStatus.display_name}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.btnOutlineDanger}
                    onPress={disconnectWhatsApp}
                  >
                    <Text style={styles.btnOutlineDangerText}>Déconnecter</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Options si non connecté */}
            {!waConnected && !waSubmitted && (
              <>
                <View style={styles.waOptions}>
                  {/* Connexion Simple */}
                  <TouchableOpacity
                    style={[
                      styles.waOptionCard,
                      waConnectionType === "simple" &&
                        styles.waOptionCardSelected,
                    ]}
                    onPress={() => setWaConnectionType("simple")}
                    activeOpacity={0.85}
                  >
                    <View style={styles.waOptionCardHeader}>
                      <View
                        style={[
                          styles.waRadio,
                          waConnectionType === "simple" && styles.waRadioActive,
                        ]}
                      >
                        {waConnectionType === "simple" ? (
                          <View style={styles.waRadioInner} />
                        ) : null}
                      </View>
                      <View
                        style={[styles.waBadge, { backgroundColor: G_PALE }]}
                      >
                        <Text style={[styles.waBadgeText, { color: G_DEEP }]}>
                          GRATUIT
                        </Text>
                      </View>
                    </View>
                    <Text style={{ fontSize: 32, marginBottom: 8 }}>📱</Text>
                    <Text style={styles.waOptionTitle}>Connexion Simple</Text>
                    <Text style={styles.waOptionDesc}>
                      Connectez votre numéro pour recevoir les commandes. Vous
                      répondez manuellement à vos clients.
                    </Text>
                    {[
                      "Recevoir les commandes sur WhatsApp",
                      "Nom de boutique personnalisé",
                      "Configuration instantanée",
                    ].map((f) => (
                      <View key={f} style={styles.waFeatureRow}>
                        <Text style={{ color: G, fontSize: 12 }}>✓</Text>
                        <Text style={styles.waFeatureText}>{f}</Text>
                      </View>
                    ))}
                  </TouchableOpacity>

                  {/* Agent IA */}
                  <TouchableOpacity
                    style={[
                      styles.waOptionCard,
                      styles.waOptionCardPremium,
                      waConnectionType === "agent_ia" &&
                        styles.waOptionCardSelected,
                      waConnectionType === "agent_ia" &&
                        styles.waOptionCardSelectedGold,
                    ]}
                    onPress={() => setWaConnectionType("agent_ia")}
                    activeOpacity={0.85}
                  >
                    <View style={styles.waOptionCardHeader}>
                      <View
                        style={[
                          styles.waRadio,
                          waConnectionType === "agent_ia" && {
                            borderColor: GOLD,
                          },
                        ]}
                      >
                        {waConnectionType === "agent_ia" ? (
                          <View
                            style={[
                              styles.waRadioInner,
                              { backgroundColor: GOLD },
                            ]}
                          />
                        ) : null}
                      </View>
                      <View
                        style={[styles.waBadge, { backgroundColor: GOLD_PALE }]}
                      >
                        <Text style={[styles.waBadgeText, { color: GOLD }]}>
                          PREMIUM
                        </Text>
                      </View>
                    </View>
                    <Text style={{ fontSize: 32, marginBottom: 8 }}>🤖</Text>
                    <Text style={styles.waOptionTitle}>
                      Agent IA Automatique
                    </Text>
                    <Text style={styles.waOptionDesc}>
                      Un assistant IA répond automatiquement 24h/24, prend les
                      commandes et répond aux questions.
                    </Text>
                    {[
                      "Réponses automatiques 24h/24",
                      "Agent IA personnalisable",
                      "Prise de commande automatique",
                    ].map((f) => (
                      <View key={f} style={styles.waFeatureRow}>
                        <Text style={{ color: GOLD, fontSize: 12 }}>✓</Text>
                        <Text style={styles.waFeatureText}>{f}</Text>
                      </View>
                    ))}
                    <View style={styles.waPriceRow}>
                      <Text style={[styles.waPriceVal, { color: GOLD }]}>
                        2 000 F
                      </Text>
                      <Text style={styles.waPriceLbl}> activation unique</Text>
                    </View>
                  </TouchableOpacity>
                </View>

                {/* Form Connexion Simple */}
                {waConnectionType === "simple" && (
                  <SectionCard
                    icon="📱"
                    title="Connexion Simple"
                    sub="Gratuit - Configuration rapide"
                    badge="Gratuit"
                    badgeColor="green"
                    style={{ marginTop: 12 }}
                  >
                    <FieldGroup label="Numéro WhatsApp" required>
                      <StyledInput
                        value={waForm.numero}
                        onChangeText={(v) =>
                          setWaForm((wf) => ({ ...wf, numero: v }))
                        }
                        placeholder="+225 07 XX XX XX XX"
                        keyboardType="phone-pad"
                      />
                      <Text style={styles.fieldHintStandalone}>
                        Ce numéro recevra les commandes de vos clients
                      </Text>
                    </FieldGroup>

                    <FieldGroup label="Nom de la boutique" required>
                      <StyledInput
                        value={waForm.display_name}
                        onChangeText={(v) =>
                          setWaForm((wf) => ({ ...wf, display_name: v }))
                        }
                        placeholder="Ex: Awa Mode Official"
                      />
                      <Text style={styles.fieldHintStandalone}>
                        Nom visible par vos clients dans WhatsApp
                      </Text>
                    </FieldGroup>

                    <View style={styles.waFormFooter}>
                      <Text style={styles.waFormFooterInfo}>
                        <Text style={{ fontWeight: "700", color: INK }}>
                          Gratuit
                        </Text>{" "}
                        — activation instantanée
                      </Text>
                      <TouchableOpacity
                        style={[styles.btnWA, waLoading && styles.btnDisabled]}
                        onPress={submitWASimple}
                        disabled={waLoading}
                      >
                        <Text style={styles.btnWAText}>
                          {waLoading
                            ? "Connexion…"
                            : "💬 Connecter mon WhatsApp"}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </SectionCard>
                )}

                {/* Form Agent IA */}
                {waConnectionType === "agent_ia" && (
                  <SectionCard
                    icon="🤖"
                    title="Agent IA Automatique"
                    sub="Premium - Connexion via Meta Business"
                    badge="Premium"
                    badgeColor="gold"
                    style={{ marginTop: 12 }}
                  >
                    <View style={styles.waWarning}>
                      <Text style={styles.waWarningText}>
                        ⚠️{" "}
                        <Text style={{ fontWeight: "700", color: "#BF360C" }}>
                          Important :
                        </Text>{" "}
                        Le numéro à connecter{" "}
                        <Text style={{ fontWeight: "700" }}>
                          ne doit pas avoir de compte WhatsApp existant
                        </Text>
                        . Il sera supprimé définitivement si un compte existe.
                      </Text>
                    </View>

                    <FieldGroup label="Nom de l'Agent IA" required>
                      <StyledInput
                        value={waForm.nom_agent_ia}
                        onChangeText={(v) =>
                          setWaForm((wf) => ({ ...wf, nom_agent_ia: v }))
                        }
                        placeholder="Ex: Assistant Awa, Bot Boutique…"
                      />
                    </FieldGroup>

                    <FieldGroup label="Nom de la boutique" required>
                      <StyledInput
                        value={waForm.display_name}
                        onChangeText={(v) =>
                          setWaForm((wf) => ({ ...wf, display_name: v }))
                        }
                        placeholder="Ex: Awa Mode Official"
                      />
                    </FieldGroup>

                    <FieldGroup label="Personne à contacter" required>
                      <StyledInput
                        value={waForm.nom_contact}
                        onChangeText={(v) =>
                          setWaForm((wf) => ({ ...wf, nom_contact: v }))
                        }
                        placeholder="Ex: Awa Koné"
                      />
                    </FieldGroup>

                    <FieldGroup label="Numéro de contact" required>
                      <StyledInput
                        value={waForm.contact_agent}
                        onChangeText={(v) =>
                          setWaForm((wf) => ({ ...wf, contact_agent: v }))
                        }
                        placeholder="+225 05 XX XX XX XX"
                        keyboardType="phone-pad"
                      />
                    </FieldGroup>

                    <View style={styles.waFormFooter}>
                      <Text style={styles.waFormFooterInfo}>
                        <Text style={{ fontWeight: "700", color: INK }}>
                          2 000 F CFA
                        </Text>{" "}
                        — activation unique
                      </Text>
                      <TouchableOpacity style={styles.btnMeta}>
                        <Text style={styles.btnMetaText}>
                          Facebook Se connecter avec Meta →
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </SectionCard>
                )}
              </>
            )}

            {/* Confirmation */}
            {waSubmitted && (
              <View style={styles.card}>
                <View style={styles.waConfirm}>
                  <Text style={{ fontSize: 48 }}>✅</Text>
                  <Text style={styles.waConfirmTitle}>
                    {waConnectionType === "simple"
                      ? "WhatsApp connecté !"
                      : "WhatsApp Business connecté !"}
                  </Text>
                  <Text style={styles.waConfirmDesc}>
                    Votre numéro{" "}
                    <Text style={{ fontWeight: "700", color: INK }}>
                      {waForm.numero}
                    </Text>{" "}
                    est connecté à la boutique{" "}
                    <Text style={{ fontWeight: "700", color: INK }}>
                      {waForm.display_name}
                    </Text>
                    .
                  </Text>
                </View>
              </View>
            )}
          </>
        )}
      </Animated.ScrollView>

      {/* ── Toast ── */}
      {!!toastMsg && (
        <Animated.View
          style={[
            styles.toast,
            toastType === "success" ? styles.toastSuccess : styles.toastError,
            {
              opacity: toastAnim,
              transform: [
                {
                  translateY: toastAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [20, 0],
                  }),
                },
              ],
              bottom: insets.bottom + 20,
            },
          ]}
        >
          <Text style={styles.toastText}>
            {toastType === "success" ? "✓  " : "✕  "}
            {toastMsg}
          </Text>
        </Animated.View>
      )}

      {/* ── Modal Config Paiement ── */}
      <Modal
        visible={showPaymentModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPaymentModal(false)}
      >
        <TouchableOpacity
          style={styles.pickerOverlay}
          onPress={() => setShowPaymentModal(false)}
          activeOpacity={1}
        >
          <View style={[styles.pickerSheet, { maxHeight: "75%" }]}>
            <View style={styles.pickerHandle} />
            <View style={styles.pmModalHeader}>
              <Text style={{ fontSize: 24 }}>{selectedPayment?.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.pmModalTitle}>
                  Configurer {selectedPayment?.label}
                </Text>
                <Text style={styles.pmModalSub}>
                  Entrez vos identifiants API
                </Text>
              </View>
              <TouchableOpacity onPress={() => setShowPaymentModal(false)}>
                <Text style={{ color: MUTED, fontSize: 18 }}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.pmInfo}>
              <Text style={styles.pmInfoText}>
                ℹ️ {selectedPayment?.apiInfo}
              </Text>
            </View>

            <ScrollView style={{ padding: 20 }}>
              <Text style={styles.fieldLabel}>Nom affiché au client</Text>
              <StyledInput
                value={paymentConfigForm.nom}
                onChangeText={(v) =>
                  setPaymentConfigForm((pf) => ({ ...pf, nom: v }))
                }
                placeholder={selectedPayment?.label}
              />
              <View style={{ height: 12 }} />
              <Text style={styles.fieldLabel}>
                Clé API / Token <Text style={{ color: G_DEEP }}>*</Text>
              </Text>
              <StyledInput
                value={paymentConfigForm.api_key}
                onChangeText={(v) =>
                  setPaymentConfigForm((pf) => ({ ...pf, api_key: v }))
                }
                placeholder="Votre clé API…"
              />
              <View style={{ height: 12 }} />
              <Text style={styles.fieldLabel}>
                Numéro de compte / Merchant ID
              </Text>
              <StyledInput
                value={paymentConfigForm.merchant_id}
                onChangeText={(v) =>
                  setPaymentConfigForm((pf) => ({ ...pf, merchant_id: v }))
                }
                placeholder="Ex: CI-XXXXX-XXX"
              />
              <View style={{ height: 20 }} />
            </ScrollView>

            <View style={styles.pmModalFooter}>
              <TouchableOpacity
                style={styles.btnOutline}
                onPress={() => setShowPaymentModal(false)}
              >
                <Text style={styles.btnOutlineText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={savePaymentConfig}
              >
                <Text style={styles.saveBtnText}>✓ Enregistrer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ── Modal Jeko ── */}
      <Modal
        visible={showJekoModal}
        animationType="slide"
        presentationStyle={
          Platform.OS === "ios" ? "pageSheet" : "overFullScreen"
        }
        onRequestClose={() => setShowJekoModal(false)}
      >
        <View style={[styles.jekoModalRoot, { paddingTop: insets.top }]}>
          <View style={styles.jekoModalHeader}>
            <View style={styles.jekoModalIconBox}>
              <Text style={{ fontSize: 22, color: WHITE }}>💳</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.jekoModalTitle}>
                Créer votre portefeuille Jeko
              </Text>
              <Text style={styles.jekoModalSub}>
                Acceptez tous les mobile money en un seul compte
              </Text>
            </View>
            <TouchableOpacity onPress={() => setShowJekoModal(false)}>
              <Text style={{ color: MUTED, fontSize: 20 }}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ padding: 20 }}
            showsVerticalScrollIndicator={false}
          >
            {/* Opérateurs */}
            <View style={styles.jekoOpsGrid}>
              {JEKO_OPERATORS.map((op) => (
                <View
                  key={op.name}
                  style={[styles.jekoOpCard, { backgroundColor: op.bg }]}
                >
                  <Text style={{ fontSize: 18 }}>{op.icon}</Text>
                  <Text style={styles.jekoOpCardText}>{op.name}</Text>
                </View>
              ))}
            </View>

            {/* Section propriétaire */}
            <Text style={styles.jekoSectionTitle}>
              Informations du propriétaire
            </Text>

            <View style={styles.formGrid}>
              <View style={styles.formGridHalf}>
                <FieldGroup label="Prénom" required>
                  <StyledInput
                    value={jekoForm.prenom}
                    onChangeText={(v) =>
                      setJekoForm((jf) => ({ ...jf, prenom: v }))
                    }
                    placeholder="Ex: Awa"
                  />
                </FieldGroup>
              </View>
              <View style={styles.formGridHalf}>
                <FieldGroup label="Nom" required>
                  <StyledInput
                    value={jekoForm.nom}
                    onChangeText={(v) =>
                      setJekoForm((jf) => ({ ...jf, nom: v }))
                    }
                    placeholder="Ex: Koné"
                  />
                </FieldGroup>
              </View>
            </View>

            <FieldGroup label="Téléphone" required>
              <StyledInput
                value={jekoForm.telephone}
                onChangeText={(v) =>
                  setJekoForm((jf) => ({ ...jf, telephone: v }))
                }
                placeholder="+225 07 XX XX XX XX"
                keyboardType="phone-pad"
              />
            </FieldGroup>

            <FieldGroup label="Sexe">
              <View style={styles.sexeRow}>
                {[
                  { value: "M", label: "Homme" },
                  { value: "F", label: "Femme" },
                ].map((s) => (
                  <TouchableOpacity
                    key={s.value}
                    style={[
                      styles.sexeBtn,
                      jekoForm.sexe === s.value && styles.sexeBtnActive,
                    ]}
                    onPress={() =>
                      setJekoForm((jf) => ({ ...jf, sexe: s.value }))
                    }
                  >
                    <Text
                      style={[
                        styles.sexeBtnText,
                        jekoForm.sexe === s.value && { color: WHITE },
                      ]}
                    >
                      {s.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </FieldGroup>

            {/* Section boutique */}
            <Text style={[styles.jekoSectionTitle, { marginTop: 20 }]}>
              Informations de la boutique
            </Text>

            <FieldGroup label="Nom de la boutique" required>
              <StyledInput
                value={jekoForm.nom_boutique}
                onChangeText={(v) =>
                  setJekoForm((jf) => ({ ...jf, nom_boutique: v }))
                }
                placeholder="Ex: Awa Mode Boutique"
              />
            </FieldGroup>

            <FieldGroup label="Ville">
              <SelectPicker
                value={jekoForm.ville}
                options={[
                  { value: "abidjan", label: "Abidjan" },
                  { value: "bouake", label: "Bouaké" },
                  { value: "yamoussoukro", label: "Yamoussoukro" },
                  { value: "korhogo", label: "Korhogo" },
                  { value: "san_pedro", label: "San-Pedro" },
                ]}
                onChange={(v) => setJekoForm((jf) => ({ ...jf, ville: v }))}
                label="Ville"
              />
            </FieldGroup>

            {/* Avertissement frais */}
            <View style={styles.jekoPayInfo}>
              <Text style={styles.jekoPayInfoText}>
                ⚠️ Frais de création :{" "}
                <Text style={{ fontWeight: "700", color: "#BF360C" }}>
                  0 FCFA
                </Text>
                . Payable lors de la vérification du compte.
              </Text>
            </View>

            <View style={{ height: 20 }} />
          </ScrollView>

          <View
            style={[
              styles.jekoModalFooter,
              { paddingBottom: insets.bottom || 20 },
            ]}
          >
            <TouchableOpacity
              style={styles.btnOutline}
              onPress={() => setShowJekoModal(false)}
            >
              <Text style={styles.btnOutlineText}>Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.btnJeko,
                { flex: 1 },
                jekoLoading && styles.btnDisabled,
              ]}
              onPress={createJekoAccount}
              disabled={jekoLoading}
            >
              {jekoLoading ? (
                <ActivityIndicator color={WHITE} size="small" />
              ) : (
                <Text style={styles.btnJekoText}>Créer mon compte Jeko →</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const SHADOW = {
  shadowColor: "rgba(13,31,26,0.1)",
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 1,
  shadowRadius: 14,
  elevation: 4,
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: SURFACE },

  loadingWrap: {
    flex: 1,
    backgroundColor: SURFACE,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  loadingText: { fontSize: 14, color: MUTED },

  stickyTop: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
    backgroundColor: SURFACE,
    zIndex: 10,
  },

  topbar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: WHITE,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
  },
  backBtnText: { fontSize: 18, color: INK },
  topbarTitle: { fontSize: 18, fontWeight: "700", color: INK },
  saveBtn: {
    backgroundColor: G,
    borderRadius: 50,
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexShrink: 0,
    shadowColor: G,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { fontSize: 12.5, fontWeight: "700", color: WHITE },

  tabsScroll: { backgroundColor: WHITE },
  tabsContent: {
    paddingHorizontal: 16,
    paddingBottom: 0,
    gap: 0,
    flexDirection: "row",
  },
  tabBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 5,
    position: "relative",
  },
  tabBtnActive: {},
  tabBtnIcon: { fontSize: 14 },
  tabBtnLabel: {
    fontSize: 13,
    fontWeight: "500",
    color: MUTED,
    whiteSpace: "nowrap",
  },
  tabBtnLabelActive: { color: G, fontWeight: "700" },
  tabUnderline: {
    position: "absolute",
    bottom: 0,
    left: 8,
    right: 8,
    height: 2.5,
    backgroundColor: G,
    borderRadius: 2,
  },

  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 0 },

  errBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFEBEE",
    borderWidth: 1,
    borderColor: "#FFCDD2",
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    gap: 8,
  },
  errText: { flex: 1, fontSize: 13, color: RED },
  errClose: { fontSize: 14, color: RED, fontWeight: "600" },

  // ── Card ──────────────────────────────────────────────────────────────────
  card: {
    backgroundColor: WHITE,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER,
    overflow: "hidden",
    marginBottom: 16,
    ...SHADOW,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
    gap: 10,
  },
  cardHeaderLeft: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    flex: 1,
  },
  cardIcon: { fontSize: 20, marginTop: 1 },
  cardTitle: { fontSize: 14, fontWeight: "700", color: INK },
  cardSub: { fontSize: 12, color: MUTED, marginTop: 2 },
  cardBody: { padding: 16, gap: 14, display: "flex", flexDirection: "column" },

  badge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 50,
    flexShrink: 0,
  },
  badgeText: { fontSize: 10.5, fontWeight: "700" },

  // ── Fields ────────────────────────────────────────────────────────────────
  fieldGroup: { gap: 6 },
  fieldLabel: { fontSize: 12.5, fontWeight: "600", color: INK },
  fieldHint: { fontSize: 11, color: MUTED, fontWeight: "400" },
  fieldHintStandalone: { fontSize: 11, color: MUTED, marginTop: 4 },
  charCount: { fontSize: 11, color: MUTED, textAlign: "right" },

  input: {
    borderWidth: 1.5,
    borderColor: BORDER,
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 13.5,
    color: INK,
    backgroundColor: WHITE,
  },
  inputMulti: { minHeight: 90, textAlignVertical: "top" },
  inputFocused: {
    borderColor: G,
    shadowColor: G,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },

  selectBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1.5,
    borderColor: BORDER,
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 11,
    backgroundColor: WHITE,
  },
  selectBtnText: { fontSize: 13.5, color: INK, flex: 1 },
  selectArrow: { fontSize: 14, color: MUTED },

  slugPreview: {
    backgroundColor: G_PALE,
    borderRadius: 7,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 2,
  },
  slugPreviewText: { fontSize: 12, color: G_DEEP },

  // ── Picker ────────────────────────────────────────────────────────────────
  pickerOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "flex-end",
  },
  pickerSheet: {
    backgroundColor: WHITE,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 20,
    maxHeight: "60%",
  },
  pickerHandle: {
    width: 36,
    height: 4,
    backgroundColor: BORDER_MED,
    borderRadius: 2,
    alignSelf: "center",
    marginVertical: 12,
  },
  pickerTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: INK,
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  pickerItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  pickerItemActive: { backgroundColor: G_PALE },
  pickerItemText: { fontSize: 14, color: INK },

  // ── Banner/Logo ────────────────────────────────────────────────────────────
  bannerWrap: {
    height: 130,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: BORDER,
    backgroundColor: G_PALE,
    position: "relative",
  },
  bannerImg: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  bannerPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  bannerPlaceholderText: {
    fontSize: 13,
    fontWeight: "600",
    color: MUTED,
    opacity: 0.6,
  },
  bannerPlaceholderSub: { fontSize: 11, color: MUTED, opacity: 0.45 },
  bannerOverlay: {
    position: "absolute",
    bottom: 8,
    right: 8,
    backgroundColor: "rgba(13,31,26,0.6)",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },

  logoSection: { flexDirection: "row", alignItems: "center", gap: 14 },
  logoThumb: {
    width: 68,
    height: 68,
    borderRadius: 14,
    backgroundColor: SURFACE,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    overflow: "hidden",
    position: "relative",
  },
  logoImg: {
    width: "100%",
    height: "100%",
    borderRadius: 14,
  },
  logoOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(13,31,26,0.3)",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
  },
  logoInfoTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: INK,
    marginBottom: 3,
  },
  logoInfoHint: { fontSize: 12, color: MUTED, lineHeight: 17, marginBottom: 8 },

  // ── Colors ────────────────────────────────────────────────────────────────
  colorRow: { flexDirection: "row", gap: 8, paddingVertical: 4 },
  colorSwatch: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  colorSwatchSelected: { borderColor: INK, transform: [{ scale: 1.12 }] },
  colorHexRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
  },
  colorHexPreview: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: BORDER,
  },
  colorHex: {
    fontSize: 12,
    color: MUTED,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
  },

  // ── Toggle rows ────────────────────────────────────────────────────────────
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
    gap: 12,
  },
  toggleRowLabel: { fontSize: 13.5, fontWeight: "500", color: INK },
  toggleRowHint: { fontSize: 11.5, color: MUTED, marginTop: 2 },

  // ── Buttons ────────────────────────────────────────────────────────────────
  btnOutline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: SURFACE,
    borderWidth: 1.5,
    borderColor: BORDER,
    borderRadius: 50,
  },
  btnOutlineText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: INK,
  },
  btnOutlineDanger: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: "rgba(198,40,40,.07)",
    borderWidth: 1,
    borderColor: "rgba(198,40,40,.25)",
    borderRadius: 50,
  },
  btnOutlineDangerText: {
    fontSize: 12,
    fontWeight: "600",
    color: RED,
  },
  btnDisabled: { opacity: 0.6 },

  // ── Jeko ──────────────────────────────────────────────────────────────────
  jekoCard: {
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#1A0E3C",
    marginBottom: 16,
    ...SHADOW,
  },
  jekoKente: {
    height: 4,
    backgroundColor: "#6C47FF",
  },
  jekoBadgeRow: { paddingHorizontal: 18, paddingTop: 14 },
  jekoRecoLabel: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(108,71,255,0.2)",
    borderWidth: 1,
    borderColor: "rgba(108,71,255,0.3)",
    borderRadius: 50,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  jekoRecoText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#C4B5FD",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  jekoContent: {
    flexDirection: "row",
    gap: 14,
    padding: 18,
    paddingTop: 12,
  },
  jekoIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "rgba(108,71,255,0.25)",
    borderWidth: 1,
    borderColor: "rgba(108,71,255,0.3)",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  jekoTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: WHITE,
    marginBottom: 6,
  },
  jekoDesc: {
    fontSize: 12.5,
    color: "rgba(255,255,255,0.55)",
    lineHeight: 18,
    marginBottom: 10,
  },
  jekoOps: { flexDirection: "row", gap: 5, flexWrap: "wrap" },
  jekoOpChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 50,
  },
  jekoOpText: { fontSize: 10.5, fontWeight: "600", color: INK },
  jekoFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingBottom: 18,
    gap: 12,
    flexWrap: "wrap",
  },
  jekoPriceVal: {
    fontSize: 22,
    fontWeight: "700",
    color: WHITE,
    lineHeight: 26,
  },
  jekoPriceSub: {
    fontSize: 11,
    color: "rgba(255,255,255,0.38)",
    marginTop: 2,
  },
  btnJeko: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 11,
    backgroundColor: "#6C47FF",
    borderRadius: 50,
    shadowColor: "#6C47FF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 5,
  },
  btnJekoText: { fontSize: 13, fontWeight: "700", color: WHITE },
  jekoConnectedChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: "rgba(30,185,128,0.15)",
    borderRadius: 50,
    borderWidth: 1,
    borderColor: "rgba(30,185,128,0.3)",
  },

  // Jeko success
  jekoSuccessCard: {
    borderColor: "#6C47FF",
    borderWidth: 2,
    marginBottom: 16,
  },
  jekoSuccessHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 12,
  },
  jekoSuccessTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: INK,
    marginBottom: 2,
  },
  jekoSuccessSub: { fontSize: 12, color: MUTED },
  jekoSuccessStep: {
    fontSize: 12.5,
    color: "#5D4037",
    lineHeight: 19,
    backgroundColor: "#FFF8E1",
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: "#FFE082",
    marginBottom: 12,
  },
  jekoSuccessLinks: { flexDirection: "row", gap: 8 },

  // Jeko Modal
  jekoModalRoot: {
    flex: 1,
    backgroundColor: WHITE,
  },
  jekoModalHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    padding: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  jekoModalIconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: "#6C47FF",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  jekoModalTitle: { fontSize: 15, fontWeight: "700", color: INK },
  jekoModalSub: { fontSize: 12, color: MUTED, marginTop: 2 },
  jekoOpsGrid: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
    marginBottom: 20,
  },
  jekoOpCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  jekoOpCardText: { fontSize: 12.5, fontWeight: "600", color: INK },
  jekoSectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: INK,
    marginBottom: 12,
  },
  jekoPayInfo: {
    backgroundColor: "#FFF8E1",
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#FFE082",
    marginTop: 16,
  },
  jekoPayInfoText: {
    fontSize: 12.5,
    color: "#5D4037",
    lineHeight: 19,
  },
  jekoModalFooter: {
    flexDirection: "row",
    gap: 10,
    padding: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BORDER,
    backgroundColor: SURFACE,
  },

  formGrid: { flexDirection: "row", gap: 12 },
  formGridHalf: { flex: 1 },

  sexeRow: { flexDirection: "row", gap: 10 },
  sexeBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: BORDER,
    alignItems: "center",
    backgroundColor: WHITE,
  },
  sexeBtnActive: { backgroundColor: G, borderColor: G },
  sexeBtnText: { fontSize: 13.5, fontWeight: "600", color: INK },

  // ── Payments ──────────────────────────────────────────────────────────────
  paymentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
    gap: 8,
  },
  paymentRowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  paymentIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  paymentName: { fontSize: 14, fontWeight: "600", color: INK },
  paymentHint: { fontSize: 11.5, color: MUTED, marginTop: 1 },
  paymentRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  configBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: BORDER,
    backgroundColor: WHITE,
  },
  configBtnDone: {
    backgroundColor: G_PALE,
    borderColor: G_MID,
  },
  configBtnText: { fontSize: 11, fontWeight: "600", color: MUTED },

  // Payment modal
  pmModalHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 20,
    paddingBottom: 14,
  },
  pmModalTitle: { fontSize: 15, fontWeight: "700", color: INK },
  pmModalSub: { fontSize: 12, color: MUTED, marginTop: 1 },
  pmInfo: {
    backgroundColor: G_PALE,
    marginHorizontal: 20,
    borderRadius: 9,
    padding: 10,
    marginBottom: 4,
  },
  pmInfoText: { fontSize: 12.5, color: G_DEEP, lineHeight: 18 },
  pmModalFooter: {
    flexDirection: "row",
    gap: 10,
    padding: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BORDER,
    backgroundColor: SURFACE,
  },

  // ── WhatsApp ──────────────────────────────────────────────────────────────
  waHero: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    backgroundColor: "#0B1A14",
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    overflow: "hidden",
    position: "relative",
    ...SHADOW,
  },
  waHeroGlow: {
    position: "absolute",
    top: -40,
    right: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: "rgba(37,211,102,0.12)",
  },
  waHeroIconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: "#25D366",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  waHeroTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: WHITE,
    marginBottom: 4,
  },
  waHeroDesc: {
    fontSize: 12.5,
    color: "rgba(255,255,255,0.45)",
    lineHeight: 18,
  },

  waStatusCard: {
    borderColor: "#25D366",
    borderWidth: 1.5,
    marginBottom: 16,
  },
  waStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
  },
  waStatusDotActive: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#25D366",
    flexShrink: 0,
  },
  waStatusTitle: { fontSize: 14, fontWeight: "700", color: INK },
  waStatusInfo: { fontSize: 12, color: MUTED, marginTop: 2 },

  waOptions: { flexDirection: "column", gap: 12, marginBottom: 0 },
  waOptionCard: {
    backgroundColor: WHITE,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: BORDER,
    padding: 18,
    ...SHADOW,
  },
  waOptionCardSelected: { borderColor: G },
  waOptionCardPremium: {},
  waOptionCardSelectedGold: { borderColor: GOLD },
  waOptionCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  waRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: BORDER_MED,
    alignItems: "center",
    justifyContent: "center",
  },
  waRadioActive: { borderColor: G },
  waRadioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: G,
  },
  waBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 50,
  },
  waBadgeText: { fontSize: 10, fontWeight: "700", letterSpacing: 0.5 },
  waOptionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: INK,
    marginBottom: 7,
  },
  waOptionDesc: {
    fontSize: 12.5,
    color: MUTED,
    lineHeight: 18,
    marginBottom: 12,
  },
  waFeatureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginBottom: 5,
  },
  waFeatureText: { fontSize: 12, color: INK },
  waPriceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: BORDER,
  },
  waPriceVal: { fontSize: 18, fontWeight: "700" },
  waPriceLbl: { fontSize: 11, color: MUTED },

  waWarning: {
    backgroundColor: "#FFF8E1",
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#FFE082",
    marginBottom: 4,
  },
  waWarningText: { fontSize: 12.5, color: "#5D4037", lineHeight: 18 },

  waFormFooter: {
    flexDirection: "column",
    gap: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BORDER,
    marginTop: 4,
  },
  waFormFooterInfo: { fontSize: 12, color: MUTED },

  btnWA: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    backgroundColor: "#25D366",
    borderRadius: 50,
    shadowColor: "#25D366",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  btnWAText: { fontSize: 14, fontWeight: "700", color: WHITE },

  btnMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    backgroundColor: "#1877F2",
    borderRadius: 50,
  },
  btnMetaText: { fontSize: 13.5, fontWeight: "700", color: WHITE },

  waConfirm: {
    alignItems: "center",
    padding: 36,
    gap: 12,
  },
  waConfirmTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: INK,
    textAlign: "center",
  },
  waConfirmDesc: {
    fontSize: 13.5,
    color: MUTED,
    textAlign: "center",
    lineHeight: 21,
  },

  // ── Toast ─────────────────────────────────────────────────────────────────
  toast: {
    position: "absolute",
    left: 20,
    right: 20,
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 13,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 10,
    zIndex: 999,
  },
  toastSuccess: { backgroundColor: INK_2 },
  toastError: { backgroundColor: RED },
  toastText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: WHITE,
    textAlign: "center",
  },
});
