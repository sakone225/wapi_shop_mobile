/**
 * WapiShop — SplashScreen.tsx
 * Placez ce fichier dans : src/screens/SplashScreen.tsx
 *
 * Usage : appelé depuis src/app/index.tsx avant d'afficher l'auth
 */

import React, { useEffect, useRef } from "react";
import {
    Animated,
    Dimensions,
    Easing,
    StyleSheet,
    Text,
    View,
} from "react-native";

const { width, height } = Dimensions.get("window");

// ─── Tokens ───────────────────────────────────────────────────────────────────
const G = "#00C16A";
const G_DEEP = "#008F4C";
const G_DARKER = "#00572E";
const INK = "#0A1628";

interface Props {
  onFinish: () => void;
}

// ─── Orbe animé ───────────────────────────────────────────────────────────────
function Orb({
  size,
  color,
  delay,
  style,
}: {
  size: number;
  color: string;
  delay: number;
  style?: object;
}) {
  const scale = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(delay),
      Animated.parallel([
        Animated.spring(scale, {
          toValue: 1,
          tension: 40,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    // Pulsation continue
    Animated.loop(
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.08,
          duration: 2200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 0.95,
          duration: 2200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, []);

  return (
    <Animated.View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          opacity,
          transform: [{ scale }],
          position: "absolute",
        },
        style,
      ]}
    />
  );
}

// ─── Logo animé ───────────────────────────────────────────────────────────────
function AnimatedLogo() {
  const scale = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const rotate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(300),
      Animated.parallel([
        Animated.spring(scale, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(rotate, {
          toValue: 1,
          duration: 3000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(rotate, {
          toValue: 0,
          duration: 3000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, []);

  const rotateInterp = rotate.interpolate({
    inputRange: [0, 1],
    outputRange: ["-4deg", "4deg"],
  });

  return (
    <Animated.View
      style={[
        styles.logoBox,
        { opacity, transform: [{ scale }, { rotate: rotateInterp }] },
      ]}
    >
      {/* Fond dégradé simulé */}
      <View style={styles.logoInner}>
        {/* Bulle de chat */}
        <View style={styles.logoChat}>
          {/* Checkmark */}
          <View style={styles.logoCheck}>
            <View
              style={[
                styles.checkLine,
                { width: 6, transform: [{ rotate: "45deg" }] },
              ]}
            />
            <View
              style={[
                styles.checkLine,
                {
                  width: 10,
                  transform: [{ rotate: "-45deg" }, { translateX: 4 }],
                },
              ]}
            />
          </View>
        </View>
        {/* Queue de la bulle */}
        <View style={styles.logoBubbleTail} />
      </View>
    </Animated.View>
  );
}

// ─── Particule flottante ──────────────────────────────────────────────────────
function Particle({ index }: { index: number }) {
  const y = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  const size = index % 3 === 0 ? 6 : index % 3 === 1 ? 4 : 3;
  const left = (((index * 5.5 + 3) % 100) / 100) * width;
  const top = (((index * 7.3 + 10) % 100) / 100) * height;
  const delay = ((index * 0.4) % 3) * 1000;
  const dur = (4 + (index % 5)) * 1000;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(opacity, {
            toValue: 0.5,
            duration: dur / 2,
            useNativeDriver: true,
          }),
          Animated.timing(y, {
            toValue: -20,
            duration: dur / 2,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(opacity, {
            toValue: 0,
            duration: dur / 2,
            useNativeDriver: true,
          }),
          Animated.timing(y, {
            toValue: 0,
            duration: dur / 2,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      ]),
    ).start();
  }, []);

  return (
    <Animated.View
      style={{
        position: "absolute",
        left,
        top,
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: G,
        opacity,
        transform: [{ translateY: y }],
      }}
    />
  );
}

// ─── Barre Kente animée ───────────────────────────────────────────────────────
function KenteBar() {
  const x = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(x, {
        toValue: -90,
        duration: 2000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    ).start();
  }, []);

  return (
    <View style={styles.kenteWrap}>
      {[0, 1, 2, 3, 4].map((i) => (
        <View key={i} style={styles.kenteRow}>
          {Array.from({ length: 20 }).map((_, j) => (
            <View
              key={j}
              style={[
                styles.kenteSegment,
                {
                  backgroundColor:
                    j % 3 === 0 ? G : j % 3 === 1 ? G_DEEP : G_DARKER,
                },
              ]}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

// ─── Texte animé ─────────────────────────────────────────────────────────────
function AnimatedText({
  delay,
  children,
  style,
}: {
  delay: number;
  children: React.ReactNode;
  style?: object;
}) {
  const y = useRef(new Animated.Value(16)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(delay),
      Animated.parallel([
        Animated.spring(y, {
          toValue: 0,
          tension: 60,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, []);

  return (
    <Animated.View style={{ opacity, transform: [{ translateY: y }] }}>
      <Text style={style}>{children}</Text>
    </Animated.View>
  );
}

// ─── Barre de chargement ──────────────────────────────────────────────────────
function LoadingBar() {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(800),
      Animated.timing(progress, {
        toValue: 1,
        duration: 1800,
        easing: Easing.out(Easing.ease),
        useNativeDriver: false,
      }),
    ]).start();
  }, []);

  return (
    <View style={styles.loadingTrack}>
      <Animated.View
        style={[
          styles.loadingFill,
          {
            width: progress.interpolate({
              inputRange: [0, 1],
              outputRange: ["0%", "100%"],
            }),
          },
        ]}
      />
    </View>
  );
}

// ─── SPLASH SCREEN PRINCIPAL ──────────────────────────────────────────────────
export default function SplashScreen({ onFinish }: Props) {
  const containerOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Après 3.2s → fade out → appel onFinish
    const timer = setTimeout(() => {
      Animated.timing(containerOpacity, {
        toValue: 0,
        duration: 500,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start(() => onFinish());
    }, 3200);

    return () => clearTimeout(timer);
  }, []);

  return (
    <Animated.View style={[styles.container, { opacity: containerOpacity }]}>
      {/* ── Orbes de fond ── */}
      <Orb
        size={500}
        color="rgba(0,193,106,0.18)"
        delay={0}
        style={{ top: -180, right: -120 }}
      />
      <Orb
        size={380}
        color="rgba(0,143,76,0.14)"
        delay={200}
        style={{ bottom: -120, left: -80 }}
      />
      <Orb
        size={220}
        color="rgba(0,229,122,0.12)"
        delay={400}
        style={{ top: "42%", left: "28%" }}
      />

      {/* ── Grille ── */}
      <View style={styles.grid} pointerEvents="none" />

      {/* ── Particules ── */}
      {Array.from({ length: 10 }).map((_, i) => (
        <Particle key={i} index={i} />
      ))}

      {/* ── Anneau décoratif ── */}
      <View style={styles.ring1} />
      <View style={styles.ring2} />

      {/* ── Barre Kente en haut ── */}
      <View style={styles.kenteContainer}>
        <KenteBar />
      </View>

      {/* ── Contenu central ── */}
      <View style={styles.content}>
        <AnimatedLogo />

        <AnimatedText delay={500} style={styles.brandText}>
          {"Wapi"}
          <Text style={styles.brandEm}>Shop</Text>
        </AnimatedText>

        <AnimatedText delay={700} style={styles.tagline}>
          L'agent de vente WhatsApp{"\n"}fait pour les marchandes africaines 🇨🇮
        </AnimatedText>

        {/* Pills */}
        <Animated.View style={styles.pillsRow}>
          {["24h/24", "Zéro commission", "5 min"].map((label, i) => (
            <AnimatedText key={label} delay={900 + i * 120}>
              <View style={styles.pill}>
                <View style={styles.pillDot} />
                <Text style={styles.pillText}>{label}</Text>
              </View>
            </AnimatedText>
          ))}
        </Animated.View>

        {/* Barre de chargement */}
        <View style={styles.loadingWrap}>
          <LoadingBar />
          <AnimatedText delay={900} style={styles.loadingLabel}>
            Initialisation…
          </AnimatedText>
        </View>
      </View>

      {/* ── Footer ── */}
      <View style={styles.footer}>
        <View style={styles.footerDot} />
        <Text style={styles.footerText}>
          🔒 Sécurisé · 🇨🇮 Made in Abidjan · 💚 IA WAPI
        </Text>
      </View>

      {/* ── Barre Kente en bas ── */}
      <View style={[styles.kenteContainer, { bottom: 0, top: undefined }]}>
        <KenteBar />
      </View>
    </Animated.View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F0FBF5",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  // Grille
  grid: {
    position: "absolute",
    inset: 0,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.4,
  },

  // Anneaux décoratifs
  ring1: {
    position: "absolute",
    width: 700,
    height: 700,
    borderRadius: 350,
    borderWidth: 1,
    borderColor: "rgba(0,193,106,0.1)",
    top: -250,
    right: -250,
  },
  ring2: {
    position: "absolute",
    width: 450,
    height: 450,
    borderRadius: 225,
    borderWidth: 1,
    borderColor: "rgba(0,193,106,0.08)",
    bottom: -180,
    left: -120,
  },

  // Kente
  kenteContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    overflow: "hidden",
  },
  kenteWrap: {
    flexDirection: "column",
  },
  kenteRow: {
    flexDirection: "row",
    height: 4,
  },
  kenteSegment: {
    width: 30,
    height: 4,
  },

  // Contenu
  content: {
    alignItems: "center",
    paddingHorizontal: 32,
    gap: 16,
  },

  // Logo
  logoBox: {
    width: 88,
    height: 88,
    borderRadius: 24,
    backgroundColor: G,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: G,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.45,
    shadowRadius: 24,
    elevation: 16,
    marginBottom: 8,
  },
  logoInner: {
    alignItems: "center",
    justifyContent: "center",
  },
  logoChat: {
    width: 44,
    height: 38,
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  logoBubbleTail: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderLeftColor: "rgba(255,255,255,0.95)",
    borderTopWidth: 8,
    borderTopColor: "transparent",
    alignSelf: "flex-start",
    marginLeft: 10,
  },
  logoCheck: {
    flexDirection: "row",
    alignItems: "center",
  },
  checkLine: {
    height: 2.5,
    backgroundColor: G,
    borderRadius: 2,
  },

  // Textes
  brandText: {
    fontFamily: "System",
    fontSize: 40,
    fontWeight: "700",
    color: INK,
    letterSpacing: -1,
  },
  brandEm: {
    color: G,
    fontStyle: "italic",
  },
  tagline: {
    fontSize: 14,
    fontWeight: "300",
    color: "#4A6580",
    textAlign: "center",
    lineHeight: 22,
    letterSpacing: 0.1,
  },

  // Pills
  pillsRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
    justifyContent: "center",
    marginTop: 4,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.85)",
    borderRadius: 50,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: "rgba(0,193,106,0.2)",
  },
  pillDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: G,
  },
  pillText: {
    fontSize: 11.5,
    color: "#4A6580",
    fontWeight: "400",
  },

  // Loading
  loadingWrap: {
    alignItems: "center",
    gap: 8,
    marginTop: 12,
    width: 200,
  },
  loadingTrack: {
    width: "100%",
    height: 3,
    backgroundColor: "rgba(0,193,106,0.15)",
    borderRadius: 3,
    overflow: "hidden",
  },
  loadingFill: {
    height: "100%",
    backgroundColor: G,
    borderRadius: 3,
  },
  loadingLabel: {
    fontSize: 11,
    color: "#7A92A8",
    letterSpacing: 0.5,
    fontWeight: "300",
  },

  // Footer
  footer: {
    position: "absolute",
    bottom: 24,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  footerDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: G,
  },
  footerText: {
    fontSize: 11,
    color: "#7A92A8",
    fontWeight: "300",
  },
});
