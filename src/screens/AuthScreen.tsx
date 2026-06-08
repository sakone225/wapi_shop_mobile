/**
 * WapiShop — AuthScreen.tsx
 * Placez ce fichier dans : src/screens/AuthScreen.tsx
 *
 * Gère : Register (étape 1 boutique → étape 2 infos → OTP → mot de passe)
 *       + Login
 *
 * v2 — Connexion par défaut · style iOS épuré et sophistiqué
 */

import React, { useRef, useState } from "react";
import {
    ActivityIndicator,
    Animated,
    Easing,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// ─── Config API ───────────────────────────────────────────────────────────────
const API_BASE = "https://aliadjame.com/api_what/route/auth/index.php";

// ─── Tokens ───────────────────────────────────────────────────────────────────
const G = "#00C16A";
const G_DEEP = "#008F4C";
const G_DARKER = "#00572E";
const INK = "#0A1628";
const INK_2 = "#0F1F38";
const SLATE = "#4A6580";
const SLATE_2 = "#7A92A8";
const RED = "#D94035";
const BORDER = "rgba(10,22,40,0.10)";
const SURFACE = "#F8FAF9";
const WHITE = "#FFFFFF";

// ─── Données statiques ────────────────────────────────────────────────────────
const COUNTRIES = [
  {
    code: "CI",
    name: "Côte d'Ivoire",
    flag: "🇨🇮",
    dial: "+225",
    placeholder: "07 00 00 00 00",
  },
  {
    code: "ML",
    name: "Mali",
    flag: "🇲🇱",
    dial: "+223",
    placeholder: "70 00 00 00",
  },
  {
    code: "BF",
    name: "Burkina Faso",
    flag: "🇧🇫",
    dial: "+226",
    placeholder: "70 00 00 00",
  },
  {
    code: "SN",
    name: "Sénégal",
    flag: "🇸🇳",
    dial: "+221",
    placeholder: "77 000 00 00",
  },
  {
    code: "TG",
    name: "Togo",
    flag: "🇹🇬",
    dial: "+228",
    placeholder: "90 00 00 00",
  },
];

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

// ─── Helpers ──────────────────────────────────────────────────────────────────
function generateSlug(name: string) {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

async function callApi(action: string, body: object) {
  const res = await fetch(`${API_BASE}?action=${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { ok: res.ok, data: await res.json() };
}

// ─── Composants UI ────────────────────────────────────────────────────────────

function PrimaryButton({
  label,
  onPress,
  loading = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const pressIn = () =>
    Animated.spring(scale, {
      toValue: 0.97,
      useNativeDriver: true,
      tension: 300,
      friction: 10,
    }).start();
  const pressOut = () =>
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      tension: 300,
      friction: 10,
    }).start();

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        activeOpacity={0.9}
        style={[
          styles.primaryBtn,
          (disabled || loading) && styles.primaryBtnDisabled,
        ]}
        onPress={onPress}
        onPressIn={pressIn}
        onPressOut={pressOut}
        disabled={disabled || loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <Text style={styles.primaryBtnText}>{label}</Text>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

function InputField({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = "default",
  secureTextEntry = false,
  error,
  hint,
  autoFocus = false,
  rightElement,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: any;
  secureTextEntry?: boolean;
  error?: string;
  hint?: string;
  autoFocus?: boolean;
  rightElement?: React.ReactNode;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View
        style={[
          styles.inputWrap,
          focused && styles.inputFocused,
          !!error && styles.inputError,
        ]}
      >
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="rgba(74,101,128,0.35)"
          keyboardType={keyboardType}
          secureTextEntry={secureTextEntry}
          autoFocus={autoFocus}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        {rightElement}
      </View>
      {hint && !error && <Text style={styles.fieldHint}>{hint}</Text>}
      {error && <Text style={styles.fieldErr}>{error}</Text>}
    </View>
  );
}

function AlertBanner({
  type,
  message,
  onClose,
}: {
  type: "error" | "success";
  message: string;
  onClose?: () => void;
}) {
  if (!message) return null;
  return (
    <View
      style={[
        styles.alert,
        type === "error" ? styles.alertErr : styles.alertOk,
      ]}
    >
      <Text
        style={[
          styles.alertText,
          type === "error" ? styles.alertErrText : styles.alertOkText,
        ]}
      >
        {type === "error" ? "⚠️ " : "✅ "}
        {message}
      </Text>
      {onClose && (
        <TouchableOpacity onPress={onClose} style={styles.alertClose}>
          <Text
            style={{ color: type === "error" ? RED : G_DEEP, fontSize: 13 }}
          >
            ✕
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── Barre de progression ─────────────────────────────────────────────────────
function ProgressBar({ step }: { step: number }) {
  const width = useRef(new Animated.Value(0.25)).current;
  const map: Record<number, number> = { 1: 0.25, 2: 0.5, 3: 0.75, 4: 1 };

  React.useEffect(() => {
    Animated.timing(width, {
      toValue: map[step] ?? 0.25,
      duration: 400,
      easing: Easing.out(Easing.ease),
      useNativeDriver: false,
    }).start();
  }, [step]);

  return (
    <View style={styles.progressWrap}>
      <View style={styles.progressTrack}>
        <Animated.View
          style={[
            styles.progressFill,
            {
              width: width.interpolate({
                inputRange: [0, 1],
                outputRange: ["0%", "100%"],
              }),
            },
          ]}
        />
      </View>
      <View style={styles.progressSteps}>
        {[1, 2, 3, 4].map((i) => (
          <View
            key={i}
            style={[
              styles.progressStep,
              step >= i && styles.progressStepDone,
              step === i && styles.progressStepActive,
            ]}
          >
            <Text
              style={[styles.progressStepText, step >= i && { color: "#fff" }]}
            >
              {i < step ? "✓" : i === 4 ? "🔐" : String(i)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// ─── OTP Input ────────────────────────────────────────────────────────────────
function OtpInput({
  value,
  onChange,
}: {
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const refs = [
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
  ];

  const handleChange = (text: string, i: number) => {
    const cleaned = text
      .replace(/[^A-Za-z0-9]/g, "")
      .toUpperCase()
      .slice(-1);
    const next = [...value];
    next[i] = cleaned;
    onChange(next);
    if (cleaned && i < 3) refs[i + 1].current?.focus();
  };

  const handleKeyPress = (key: string, i: number) => {
    if (key === "Backspace" && !value[i] && i > 0) {
      const next = [...value];
      next[i - 1] = "";
      onChange(next);
      refs[i - 1].current?.focus();
    }
  };

  return (
    <View style={styles.otpRow}>
      {[0, 1, 2, 3].map((i) => (
        <TextInput
          key={i}
          ref={refs[i]}
          style={[styles.otpBox, value[i] && styles.otpBoxFilled]}
          value={value[i]}
          onChangeText={(text) => handleChange(text, i)}
          onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, i)}
          maxLength={1}
          keyboardType="default"
          autoCapitalize="characters"
          textAlign="center"
          autoFocus={i === 0}
        />
      ))}
    </View>
  );
}

// ─── Sélecteur simple ─────────────────────────────────────────────────────────
function SimpleSelect({
  label,
  options,
  value,
  onChange,
  error,
}: {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TouchableOpacity
        style={[styles.selectBtn, !!error && styles.inputError]}
        onPress={() => setOpen(!open)}
      >
        <Text
          style={[
            styles.selectBtnText,
            !selected && { color: "rgba(74,101,128,0.35)" },
          ]}
        >
          {selected ? selected.label : "Sélectionnez…"}
        </Text>
        <Text style={styles.selectArrow}>{open ? "▲" : "▼"}</Text>
      </TouchableOpacity>
      {open && (
        <View style={styles.dropdown}>
          <ScrollView style={{ maxHeight: 220 }} nestedScrollEnabled>
            {options.map((opt) => (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.dropdownItem,
                  opt.value === value && styles.dropdownItemActive,
                ]}
                onPress={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
              >
                <Text
                  style={[
                    styles.dropdownItemText,
                    opt.value === value && { color: G, fontWeight: "700" },
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}
      {error && <Text style={styles.fieldErr}>{error}</Text>}
    </View>
  );
}

// ─── Force de mot de passe ────────────────────────────────────────────────────
function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;
  let strength = 0;
  if (password.length >= 8) strength++;
  if (/[A-Z]/.test(password)) strength++;
  if (/[0-9]/.test(password)) strength++;
  if (/[^A-Za-z0-9]/.test(password)) strength++;

  const colors = ["#D94035", "#F59E0B", "#00C16A", "#008F4C"];
  const labels = ["Faible", "Moyen", "Bon", "Fort"];
  const color = colors[strength - 1] || "#D94035";
  const label = labels[strength - 1] || "Très faible";

  return (
    <View style={styles.strengthWrap}>
      <View style={styles.strengthBars}>
        {[1, 2, 3, 4].map((i) => (
          <View
            key={i}
            style={[
              styles.strengthBar,
              { backgroundColor: i <= strength ? color : BORDER },
            ]}
          />
        ))}
      </View>
      <Text style={[styles.strengthLabel, { color }]}>{label}</Text>
    </View>
  );
}

// ─── Segmented Control (iOS style) ───────────────────────────────────────────
function SegmentedControl({
  mode,
  onSwitch,
}: {
  mode: "register" | "login";
  onSwitch: (m: "register" | "login") => void;
}) {
  const slideX = useRef(new Animated.Value(mode === "login" ? 1 : 0)).current;

  React.useEffect(() => {
    Animated.spring(slideX, {
      toValue: mode === "login" ? 1 : 0,
      useNativeDriver: false,
      tension: 120,
      friction: 14,
    }).start();
  }, [mode]);

  return (
    <View style={styles.segmentedWrap}>
      {/* Pill animé */}
      <Animated.View
        style={[
          styles.segmentedPill,
          {
            left: slideX.interpolate({
              inputRange: [0, 1],
              outputRange: ["2%", "50%"],
            }),
          },
        ]}
      />
      <TouchableOpacity
        style={styles.segmentedItem}
        onPress={() => onSwitch("register")}
        activeOpacity={0.7}
      >
        <Text
          style={[
            styles.segmentedText,
            mode === "register" && styles.segmentedTextActive,
          ]}
        >
          Créer ma boutique
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.segmentedItem}
        onPress={() => onSwitch("login")}
        activeOpacity={0.7}
      >
        <Text
          style={[
            styles.segmentedText,
            mode === "login" && styles.segmentedTextActive,
          ]}
        >
          Connexion
        </Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── AUTH SCREEN PRINCIPAL ────────────────────────────────────────────────────
interface AuthScreenProps {
  onAuthSuccess: (token: string, userData: object) => void;
}

export default function AuthScreen({ onAuthSuccess }: AuthScreenProps) {
  const insets = useSafeAreaInsets();

  // ── Mode & step — CONNEXION par défaut ──────────────────────────────────────
  const [mode, setMode] = useState<"register" | "login">("login");
  const [step, setStep] = useState<
    "form_1" | "form_2" | "otp" | "set_password"
  >("form_1");

  // État global
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");
  const [apiSuccess, setApiSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginPendingActivation, setLoginPendingActivation] = useState(false);

  // Formulaires register
  const [nomBoutique, setNomBoutique] = useState("");
  const [slug, setSlug] = useState("");
  const [categorie, setCategorie] = useState("");
  const [pays, setPays] = useState("CI");
  const [whatsapp, setWhatsapp] = useState("");
  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [terms, setTerms] = useState(false);

  // Formulaires login
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [otpDigits, setOtpDigits] = useState(["", "", "", ""]);

  // Erreurs champs
  const [errors, setErrors] = useState<Record<string, string>>({});

  const selectedCountry =
    COUNTRIES.find((c) => c.code === pays) || COUNTRIES[0];
  const otpCode = otpDigits.join("").toUpperCase();
  const progressStep =
    (
      { form_1: 1, form_2: 2, otp: 3, set_password: 4 } as Record<
        string,
        number
      >
    )[step] || 1;

  // ── Helpers ──────────────────────────────────────────────────────────────────
  function clearErr(field: string) {
    setErrors((e) => ({ ...e, [field]: "" }));
    setApiError("");
  }

  function switchMode(m: "register" | "login") {
    setMode(m);
    setStep("form_1");
    setApiError("");
    setApiSuccess("");
    setErrors({});
    setShowPassword(false);
    setLoginPendingActivation(false);
    setOtpDigits(["", "", "", ""]);
  }

  // ── Step 1 → Step 2 ──────────────────────────────────────────────────────────
  function goToStep2() {
    const errs: Record<string, string> = {};
    if (!nomBoutique.trim()) errs.nomBoutique = "Requis";
    if (!categorie) errs.categorie = "Requis";
    if (!whatsapp.trim()) errs.whatsapp = "Requis";
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setStep("form_2");
  }

  // ── Register ─────────────────────────────────────────────────────────────────
  async function handleRegister() {
    const errs: Record<string, string> = {};
    if (!prenom.trim()) errs.prenom = "Requis";
    if (!nom.trim()) errs.nom = "Requis";
    if (!email.trim()) errs.email = "Requis";
    if (!terms) {
      setApiError("Acceptez les conditions d'utilisation");
      return;
    }
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }

    setLoading(true);
    try {
      const { ok, data } = await callApi("register", {
        nom_boutique: nomBoutique,
        slug,
        categorie,
        pays,
        whatsapp: selectedCountry.dial + whatsapp,
        prenom,
        nom,
        email,
      });
      if (ok && data.success) {
        setStep("otp");
        setApiSuccess(data.message || "Vérifiez votre email.");
        setApiError("");
      } else {
        setApiError(data.error || "Une erreur est survenue.");
      }
    } catch {
      setApiError("Impossible de contacter le serveur.");
    } finally {
      setLoading(false);
    }
  }

  // ── Activate OTP ─────────────────────────────────────────────────────────────
  async function handleActivate() {
    if (otpCode.length !== 4) {
      setErrors({ code: "Saisissez les 4 caractères" });
      return;
    }
    const emailToUse = loginPendingActivation ? loginEmail : email;

    setLoading(true);
    try {
      const { ok, data } = await callApi("activate", {
        email: emailToUse,
        code: otpCode,
      });
      if (ok && data.success) {
        if (data.step === "set_password") {
          setStep("set_password");
          setApiSuccess("Code validé ! Choisissez votre mot de passe.");
          setApiError("");
        } else if (data.token) {
          onAuthSuccess(data.token, data);
        } else {
          switchMode("login");
          setLoginEmail(emailToUse);
          setApiSuccess("Compte activé ! Connectez-vous.");
        }
      } else {
        setErrors({ code: data.error || "Code incorrect ou expiré." });
      }
    } catch {
      setApiError("Impossible de contacter le serveur.");
    } finally {
      setLoading(false);
    }
  }

  // ── Set password ──────────────────────────────────────────────────────────────
  async function handleSetPassword() {
    if (newPassword.length < 8) {
      setErrors({ password: "Minimum 8 caractères" });
      return;
    }
    const emailToUse = loginPendingActivation ? loginEmail : email;

    setLoading(true);
    try {
      const { ok, data } = await callApi("set_password", {
        email: emailToUse,
        mot_de_passe: newPassword,
      });
      if (ok && data.success) {
        switchMode("login");
        setLoginEmail(emailToUse);
        setApiSuccess("✅ Mot de passe créé ! Connectez-vous.");
      } else {
        setApiError(data.error || "Une erreur est survenue.");
      }
    } catch {
      setApiError("Impossible de contacter le serveur.");
    } finally {
      setLoading(false);
    }
  }

  // ── Login ─────────────────────────────────────────────────────────────────────
  async function handleLogin() {
    const errs: Record<string, string> = {};
    if (!loginEmail.trim()) errs.loginEmail = "Requis";
    if (!loginPassword.trim()) errs.loginPassword = "Requis";
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }

    setLoading(true);
    try {
      const { ok, data } = await callApi("login", {
        email: loginEmail,
        mot_de_passe: loginPassword,
      });
      if (ok && data.success) {
        onAuthSuccess(data.data?.token, data.data);
      } else {
        if (data.error_code === "ACCOUNT_PENDING_VALIDATION") {
          setLoginPendingActivation(true);
          setApiError(data.message || "Compte non activé.");
          setOtpDigits(["", "", "", ""]);
        } else {
          setApiError(data.error || "Email ou mot de passe incorrect.");
        }
      }
    } catch {
      setApiError("Impossible de contacter le serveur.");
    } finally {
      setLoading(false);
    }
  }

  // ─── RENDU ────────────────────────────────────────────────────────────────────
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      {/* ── Fond épuré ── */}
      <View style={styles.bg} pointerEvents="none">
        <View style={styles.bgGlow1} />
        <View style={styles.bgGlow2} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 32,
            paddingBottom: insets.bottom + 40,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ── */}
        <View style={styles.header}>
          <View style={styles.logoBox}>
            <Text style={styles.logoEmoji}>🛍️</Text>
          </View>
          <Text style={styles.wordmark}>WapiShop</Text>
          <Text style={styles.tagline}>Commerce WhatsApp · 🇨🇮</Text>
        </View>

        {/* ── Carte principale ── */}
        <View style={styles.card}>
          {/* Segmented control iOS */}
          <View style={styles.segmentedContainer}>
            <SegmentedControl mode={mode} onSwitch={switchMode} />
          </View>

          {/* Barre de progression (register) */}
          {mode === "register" && (
            <View style={styles.progressContainer}>
              <ProgressBar step={progressStep} />
              <Text style={styles.stepLabel}>
                {step === "form_1" && "Étape 1 sur 2 · Votre boutique"}
                {step === "form_2" && "Étape 2 sur 2 · Vos informations"}
                {step === "otp" && `Code envoyé à ${email}`}
                {step === "set_password" && "Choisissez votre mot de passe"}
              </Text>
            </View>
          )}

          {/* Alerts */}
          {apiError ? (
            <AlertBanner
              type="error"
              message={apiError}
              onClose={() => setApiError("")}
            />
          ) : null}
          {apiSuccess ? (
            <AlertBanner type="success" message={apiSuccess} />
          ) : null}

          {/* ══ LOGIN ══ */}
          {mode === "login" && !loginPendingActivation && (
            <View style={styles.formBody}>
              <InputField
                label="Email"
                value={loginEmail}
                onChangeText={(v) => {
                  setLoginEmail(v);
                  clearErr("loginEmail");
                }}
                placeholder="vous@exemple.ci"
                keyboardType="email-address"
                error={errors.loginEmail}
                autoFocus
              />
              <InputField
                label="Mot de passe"
                value={loginPassword}
                onChangeText={(v) => {
                  setLoginPassword(v);
                  clearErr("loginPassword");
                }}
                placeholder="••••••••"
                secureTextEntry={!showPassword}
                error={errors.loginPassword}
                rightElement={
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeBtn}
                  >
                    <Text style={styles.eyeIcon}>
                      {showPassword ? "🙈" : "👁️"}
                    </Text>
                  </TouchableOpacity>
                }
              />

              <PrimaryButton
                label="Se connecter"
                onPress={handleLogin}
                loading={loading}
              />

              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>Pas encore membre ?</Text>
                <View style={styles.dividerLine} />
              </View>

              <TouchableOpacity
                style={styles.outlineBtn}
                onPress={() => switchMode("register")}
              >
                <Text style={styles.outlineBtnText}>Créer ma boutique →</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ══ LOGIN — OTP EN ATTENTE ══ */}
          {mode === "login" && loginPendingActivation && (
            <View style={styles.formBody}>
              <View style={styles.infoBanner}>
                <Text style={styles.infoBannerText}>
                  Votre compte n'est pas encore activé. Saisissez le code reçu
                  par email.
                </Text>
              </View>
              <Text style={styles.stepIcon}>📩</Text>
              <OtpInput value={otpDigits} onChange={setOtpDigits} />
              {errors.code && (
                <Text style={[styles.fieldErr, { textAlign: "center" }]}>
                  {errors.code}
                </Text>
              )}
              <PrimaryButton
                label="Valider et continuer"
                onPress={handleActivate}
                loading={loading}
                disabled={otpCode.length !== 4}
              />
              <TouchableOpacity
                onPress={() => {
                  setLoginPendingActivation(false);
                  setApiError("");
                }}
                style={styles.backRow}
              >
                <Text style={styles.backLink}>← Retour</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ══ REGISTER — STEP 1 ══ */}
          {mode === "register" && step === "form_1" && (
            <View style={styles.formBody}>
              <InputField
                label="Nom de la boutique"
                value={nomBoutique}
                onChangeText={(v) => {
                  setNomBoutique(v);
                  setSlug(generateSlug(v));
                  clearErr("nomBoutique");
                }}
                placeholder="Boutique Awa Mode"
                error={errors.nomBoutique}
              />
              {nomBoutique ? (
                <View style={styles.slugBadge}>
                  <Text style={styles.slugText}>
                    wapishop.ci/<Text style={styles.slugBold}>{slug}</Text>
                  </Text>
                </View>
              ) : null}

              <SimpleSelect
                label="Catégorie"
                options={CATEGORIES}
                value={categorie}
                onChange={(v) => {
                  setCategorie(v);
                  clearErr("categorie");
                }}
                error={errors.categorie}
              />

              <SimpleSelect
                label="Pays"
                options={COUNTRIES.map((c) => ({
                  value: c.code,
                  label: `${c.flag} ${c.name}`,
                }))}
                value={pays}
                onChange={(v) => {
                  setPays(v);
                  setWhatsapp("");
                }}
              />

              <View style={styles.fieldWrap}>
                <Text style={styles.fieldLabel}>WhatsApp</Text>
                <View
                  style={[
                    styles.inputWrap,
                    !!errors.whatsapp && styles.inputError,
                  ]}
                >
                  <View style={styles.dialPrefix}>
                    <Text style={styles.dialText}>
                      {selectedCountry.flag} {selectedCountry.dial}
                    </Text>
                  </View>
                  <View style={styles.dialDivider} />
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    value={whatsapp}
                    onChangeText={(v) => {
                      setWhatsapp(v);
                      clearErr("whatsapp");
                    }}
                    placeholder={selectedCountry.placeholder}
                    placeholderTextColor="rgba(74,101,128,0.35)"
                    keyboardType="phone-pad"
                  />
                </View>
                {errors.whatsapp && (
                  <Text style={styles.fieldErr}>{errors.whatsapp}</Text>
                )}
              </View>

              <PrimaryButton label="Continuer" onPress={goToStep2} />
            </View>
          )}

          {/* ══ REGISTER — STEP 2 ══ */}
          {mode === "register" && step === "form_2" && (
            <View style={styles.formBody}>
              <View style={styles.rowFields}>
                <View style={{ flex: 1 }}>
                  <InputField
                    label="Prénom"
                    value={prenom}
                    onChangeText={(v) => {
                      setPrenom(v);
                      clearErr("prenom");
                    }}
                    placeholder="Awa"
                    error={errors.prenom}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <InputField
                    label="Nom"
                    value={nom}
                    onChangeText={(v) => {
                      setNom(v);
                      clearErr("nom");
                    }}
                    placeholder="Koné"
                    error={errors.nom}
                  />
                </View>
              </View>

              <InputField
                label="Email"
                value={email}
                onChangeText={(v) => {
                  setEmail(v);
                  clearErr("email");
                }}
                placeholder="vous@exemple.ci"
                keyboardType="email-address"
                error={errors.email}
                hint="Un code de vérification vous sera envoyé"
              />

              {/* Résumé étape 1 */}
              <View style={styles.summaryCard}>
                <Text style={styles.summaryIcon}>🏪</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.summaryName}>{nomBoutique}</Text>
                  <Text style={styles.summaryMeta}>
                    {CATEGORIES.find((c) => c.value === categorie)?.label} ·{" "}
                    {selectedCountry.flag}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setStep("form_1")}>
                  <Text style={styles.summaryEdit}>Modifier</Text>
                </TouchableOpacity>
              </View>

              {/* CGU */}
              <TouchableOpacity
                style={styles.checkRow}
                onPress={() => setTerms(!terms)}
                activeOpacity={0.8}
              >
                <View
                  style={[styles.checkbox, terms && styles.checkboxChecked]}
                >
                  {terms && (
                    <Text
                      style={{ color: "#fff", fontSize: 10, fontWeight: "700" }}
                    >
                      ✓
                    </Text>
                  )}
                </View>
                <Text style={styles.checkLabel}>
                  J'accepte les <Text style={styles.linkText}>conditions</Text>{" "}
                  et la{" "}
                  <Text style={styles.linkText}>
                    politique de confidentialité
                  </Text>
                </Text>
              </TouchableOpacity>

              <PrimaryButton
                label="Créer ma boutique"
                onPress={handleRegister}
                loading={loading}
              />

              <TouchableOpacity
                onPress={() => setStep("form_1")}
                style={styles.backRow}
              >
                <Text style={styles.backLink}>← Retour</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ══ REGISTER — OTP ══ */}
          {mode === "register" && step === "otp" && (
            <View style={styles.formBody}>
              <Text style={styles.stepIcon}>📩</Text>
              <Text style={styles.otpLabel}>Code d'activation</Text>
              <OtpInput value={otpDigits} onChange={setOtpDigits} />
              {errors.code && (
                <Text style={[styles.fieldErr, { textAlign: "center" }]}>
                  {errors.code}
                </Text>
              )}
              <PrimaryButton
                label="Valider le code"
                onPress={handleActivate}
                loading={loading}
                disabled={otpCode.length !== 4}
              />
              <TouchableOpacity
                onPress={() => setStep("form_2")}
                style={styles.backRow}
              >
                <Text style={styles.backLink}>← Modifier mon email</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ══ REGISTER — SET PASSWORD ══ */}
          {mode === "register" && step === "set_password" && (
            <View style={styles.formBody}>
              <Text style={styles.stepIcon}>🔐</Text>
              <InputField
                label="Mot de passe"
                value={newPassword}
                onChangeText={(v) => {
                  setNewPassword(v);
                  clearErr("password");
                }}
                placeholder="Min. 8 caractères"
                secureTextEntry={!showPassword}
                error={errors.password}
                rightElement={
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeBtn}
                  >
                    <Text style={styles.eyeIcon}>
                      {showPassword ? "🙈" : "👁️"}
                    </Text>
                  </TouchableOpacity>
                }
              />
              <PasswordStrength password={newPassword} />
              <PrimaryButton
                label="Valider et se connecter"
                onPress={handleSetPassword}
                loading={loading}
              />
            </View>
          )}

          {/* Footer carte */}
          <View style={styles.cardFooter}>
            <Text style={styles.cardFooterText}>
              🔒 Sécurisé · Made in Abidjan · Zéro commission
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const G_DEEPER = "#005C32";

const styles = StyleSheet.create({
  // ── Layout ──────────────────────────────────────────────────────────────────
  scroll: { flex: 1, backgroundColor: "#F2F7F5" },
  scrollContent: { paddingHorizontal: 20, gap: 24 },

  // ── Fond ────────────────────────────────────────────────────────────────────
  bg: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  bgGlow1: {
    position: "absolute",
    width: 420,
    height: 420,
    borderRadius: 210,
    backgroundColor: "rgba(0,193,106,0.09)",
    top: -160,
    right: -100,
  },
  bgGlow2: {
    position: "absolute",
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: "rgba(0,143,76,0.06)",
    bottom: -80,
    left: -60,
  },

  // ── Header ──────────────────────────────────────────────────────────────────
  header: { alignItems: "center", gap: 8 },
  logoBox: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: G,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: G,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 10,
  },
  logoEmoji: { fontSize: 28 },
  wordmark: {
    fontSize: 22,
    fontWeight: "700",
    color: INK,
    letterSpacing: -0.5,
  },
  tagline: { fontSize: 12.5, color: SLATE_2, fontWeight: "400" },

  // ── Carte ───────────────────────────────────────────────────────────────────
  card: {
    backgroundColor: WHITE,
    borderRadius: 22,
    overflow: "hidden",
    shadowColor: "rgba(10,22,40,0.12)",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 28,
    elevation: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(0,0,0,0.06)",
  },

  // ── Segmented Control ────────────────────────────────────────────────────────
  segmentedContainer: { padding: 12, paddingBottom: 0 },
  segmentedWrap: {
    flexDirection: "row",
    backgroundColor: "rgba(0,193,106,0.08)",
    borderRadius: 12,
    padding: 3,
    position: "relative",
    overflow: "hidden",
  },
  segmentedPill: {
    position: "absolute",
    top: 3,
    bottom: 3,
    width: "48%",
    backgroundColor: WHITE,
    borderRadius: 10,
    shadowColor: "rgba(0,0,0,0.12)",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 2,
  },
  segmentedItem: { flex: 1, paddingVertical: 9, alignItems: "center" },
  segmentedText: { fontSize: 13, fontWeight: "500", color: SLATE },
  segmentedTextActive: { color: INK, fontWeight: "700" },

  // ── Progression ─────────────────────────────────────────────────────────────
  progressContainer: { paddingHorizontal: 20, paddingTop: 16, gap: 8 },
  progressWrap: { gap: 10 },
  progressTrack: {
    height: 3,
    backgroundColor: "rgba(0,193,106,0.12)",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: { height: "100%", backgroundColor: G, borderRadius: 3 },
  progressSteps: { flexDirection: "row", gap: 8 },
  progressStep: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: WHITE,
  },
  progressStepDone: { backgroundColor: G, borderColor: G },
  progressStepActive: { borderColor: G, transform: [{ scale: 1.1 }] },
  progressStepText: { fontSize: 9, fontWeight: "700", color: SLATE_2 },
  stepLabel: { fontSize: 12, color: SLATE_2, fontWeight: "400" },

  // ── Alerts ──────────────────────────────────────────────────────────────────
  alert: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  alertErr: {
    backgroundColor: "rgba(217,64,53,0.05)",
    borderBottomColor: "rgba(217,64,53,0.12)",
  },
  alertOk: {
    backgroundColor: "rgba(0,193,106,0.06)",
    borderBottomColor: "rgba(0,193,106,0.14)",
  },
  alertText: { flex: 1, fontSize: 13, lineHeight: 18 },
  alertErrText: { color: "#8B2012" },
  alertOkText: { color: G_DARKER },
  alertClose: { padding: 2 },

  // ── Formulaire ──────────────────────────────────────────────────────────────
  formBody: { padding: 20, gap: 16 },
  rowFields: { flexDirection: "row", gap: 12 },

  // ── Champs ──────────────────────────────────────────────────────────────────
  fieldWrap: { gap: 6 },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: SLATE,
    letterSpacing: 0.2,
    textTransform: "uppercase",
  },
  fieldHint: { fontSize: 11.5, color: SLATE_2 },
  fieldErr: { fontSize: 11.5, color: RED, fontWeight: "500" },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    backgroundColor: SURFACE,
    overflow: "hidden",
  },
  inputFocused: {
    borderColor: G,
    shadowColor: G,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 5,
    backgroundColor: WHITE,
  },
  inputError: { borderColor: RED },
  input: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    color: INK,
  },

  // ── Téléphone ───────────────────────────────────────────────────────────────
  dialPrefix: { paddingHorizontal: 12, paddingVertical: 13 },
  dialText: { fontSize: 14, fontWeight: "500", color: INK_2 },
  dialDivider: {
    width: StyleSheet.hairlineWidth,
    height: "60%",
    backgroundColor: BORDER,
  },

  // ── Sélecteur ───────────────────────────────────────────────────────────────
  selectBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    backgroundColor: SURFACE,
  },
  selectBtnText: { fontSize: 15, color: INK },
  selectArrow: { fontSize: 9, color: SLATE_2 },
  dropdown: {
    borderWidth: 1,
    borderColor: "rgba(0,193,106,0.18)",
    borderRadius: 12,
    backgroundColor: WHITE,
    marginTop: 4,
    shadowColor: INK,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 4,
    overflow: "hidden",
  },
  dropdownItem: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(0,0,0,0.04)",
  },
  dropdownItemActive: { backgroundColor: "rgba(0,193,106,0.05)" },
  dropdownItemText: { fontSize: 14, color: INK },

  // ── Slug ────────────────────────────────────────────────────────────────────
  slugBadge: {
    backgroundColor: "rgba(0,193,106,0.07)",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  slugText: { fontSize: 12, color: SLATE },
  slugBold: { color: G_DEEPER, fontWeight: "700" },

  // ── Résumé boutique ──────────────────────────────────────────────────────────
  summaryCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: SURFACE,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  summaryIcon: { fontSize: 22 },
  summaryName: { fontSize: 13, fontWeight: "700", color: INK_2 },
  summaryMeta: { fontSize: 11.5, color: SLATE_2 },
  summaryEdit: { fontSize: 12, fontWeight: "600", color: G },

  // ── Checkbox ────────────────────────────────────────────────────────────────
  checkRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: BORDER,
    backgroundColor: WHITE,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  checkboxChecked: { backgroundColor: G, borderColor: G },
  checkLabel: { flex: 1, fontSize: 13, color: SLATE, lineHeight: 19 },
  linkText: { color: G, fontWeight: "600" },

  // ── OTP ─────────────────────────────────────────────────────────────────────
  otpRow: { flexDirection: "row", gap: 12, justifyContent: "center" },
  otpBox: {
    width: 58,
    height: 62,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: BORDER,
    fontSize: 24,
    fontWeight: "700",
    color: INK,
    backgroundColor: SURFACE,
    textAlign: "center",
  },
  otpBoxFilled: { borderColor: G, backgroundColor: "rgba(0,193,106,0.04)" },
  otpLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: INK_2,
    textAlign: "center",
    marginBottom: 4,
  },

  // ── Icône étape ─────────────────────────────────────────────────────────────
  stepIcon: { fontSize: 38, textAlign: "center" },

  // ── Force mot de passe ──────────────────────────────────────────────────────
  strengthWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 2,
  },
  strengthBars: { flexDirection: "row", gap: 4 },
  strengthBar: { width: 30, height: 3, borderRadius: 2 },
  strengthLabel: { fontSize: 11.5, fontWeight: "600" },

  // ── Eye button ──────────────────────────────────────────────────────────────
  eyeBtn: { paddingHorizontal: 12 },
  eyeIcon: { fontSize: 16 },

  // ── Bouton principal ─────────────────────────────────────────────────────────
  primaryBtn: {
    backgroundColor: G,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: G,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
  },
  primaryBtnDisabled: { opacity: 0.45, shadowOpacity: 0 },
  primaryBtnText: {
    color: WHITE,
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: -0.2,
  },

  // ── Bouton secondaire (outline) ──────────────────────────────────────────────
  outlineBtn: {
    borderWidth: 1.5,
    borderColor: G,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
  },
  outlineBtnText: { color: G, fontSize: 15, fontWeight: "600" },

  // ── Divider ─────────────────────────────────────────────────────────────────
  dividerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: BORDER,
  },
  dividerText: { fontSize: 12, color: SLATE_2 },

  // ── Lien retour ─────────────────────────────────────────────────────────────
  backRow: { alignItems: "center", paddingVertical: 2 },
  backLink: { fontSize: 13.5, color: G, fontWeight: "600" },

  // ── Bannière info ────────────────────────────────────────────────────────────
  infoBanner: {
    backgroundColor: "rgba(245,158,11,0.07)",
    borderWidth: 1,
    borderColor: "rgba(245,158,11,0.18)",
    borderRadius: 12,
    padding: 12,
  },
  infoBannerText: { fontSize: 13, color: INK_2, lineHeight: 19 },

  // ── Footer carte ─────────────────────────────────────────────────────────────
  cardFooter: {
    paddingVertical: 14,
    alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER,
    backgroundColor: SURFACE,
  },
  cardFooterText: { fontSize: 11, color: SLATE_2, letterSpacing: 0.1 },
});
