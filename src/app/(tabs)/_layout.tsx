/**
 * app/(tabs)/_layout.tsx
 * Tab bar native Expo Router — style WapiShop
 */

import { Tabs } from "expo-router";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// ─── Tokens (identiques à DashboardScreen) ────────────────────────────────────
const G = "#00C16A";
const G_DEEP = "#008F4C";
const G_PALE = "rgba(0,193,106,0.09)";
const INK = "#0A1628";
const INK_2 = "#0F1F38";
const SLATE_2 = "#7A92A8";
const WHITE = "#FFFFFF";
const BORDER = "rgba(10,22,40,0.08)";

// ─── Tab icon ──────────────────────────────────────────────────────────────────
function TabIcon({
  emoji,
  label,
  focused,
  accent = G,
}: {
  emoji: string;
  label: string;
  focused: boolean;
  accent?: string;
}) {
  return (
    <View style={[ti.wrap, focused && { backgroundColor: `${accent}14` }]}>
      <Text style={ti.emoji}>{emoji}</Text>
    </View>
  );
}

const ti = StyleSheet.create({
  wrap: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  emoji: { fontSize: 18 },
});

// ─── Layout ───────────────────────────────────────────────────────────────────
export default function TabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: WHITE,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: BORDER,
          height: 56 + insets.bottom,
          paddingBottom: insets.bottom,
          paddingTop: 6,
          // iOS card shadow
          shadowColor: INK,
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.07,
          shadowRadius: 16,
          elevation: 12,
        },
        tabBarActiveTintColor: G_DEEP,
        tabBarInactiveTintColor: SLATE_2,
        tabBarLabelStyle: {
          fontSize: 9.5,
          fontWeight: "600",
          marginTop: 1,
        },
        tabBarItemStyle: {
          paddingVertical: 2,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Accueil",
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="⊞" label="Accueil" focused={focused} accent={G} />
          ),
        }}
      />
      <Tabs.Screen
        name="commandes"
        options={{
          title: "Commandes",
          tabBarIcon: ({ focused }) => (
            <TabIcon
              emoji="📦"
              label="Commandes"
              focused={focused}
              accent={G}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="produits"
        options={{
          title: "Produits",
          tabBarIcon: ({ focused }) => (
            <TabIcon
              emoji="🛍️"
              label="Produits"
              focused={focused}
              accent="#3B82F6"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="conversations"
        options={{
          title: "Messages",
          tabBarIcon: ({ focused }) => (
            <TabIcon
              emoji="💬"
              label="Messages"
              focused={focused}
              accent="#8B5CF6"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="parametres"
        options={{
          title: "Paramètres",
          tabBarIcon: ({ focused }) => (
            <TabIcon
              emoji="⚙️"
              label="Paramètres"
              focused={focused}
              accent={SLATE_2}
            />
          ),
        }}
      />

      {/* Écrans cachés de la tab bar (accessibles via router.push) */}
      <Tabs.Screen name="partager" options={{ href: null }} />
      <Tabs.Screen name="statistiques" options={{ href: null }} />
      <Tabs.Screen name="personnaliser" options={{ href: null }} />
    </Tabs>
  );
}
