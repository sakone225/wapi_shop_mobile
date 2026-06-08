// src/app/(tabs)/commandes.tsx
import OrdersScreen from "@/screens/OrdersScreen";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";

export default function CommandesTab() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    async function load() {
      try {
        const t = await SecureStore.getItemAsync("sw_token");
        const u = await SecureStore.getItemAsync("sw_user");

        if (!t) {
          router.replace("/");
          return;
        }

        setToken(t);
        setUser(u ? JSON.parse(u) : null);
      } catch {
        router.replace("/");
      }
    }

    load();
  }, []);

  // ⏳ attendre le chargement du token
  if (token === null) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#F4F9F6",
        }}
      >
        <ActivityIndicator size="large" color="#00C16A" />
      </View>
    );
  }

  return (
    <OrdersScreen
      token={token}
      user={user}
      onNavigate={(screen) => {
        if (screen === "commandes/nouveau") {
          router.push("/(tabs)/ajout-commande" as any);
        } else if (screen.startsWith("commandes/")) {
          router.push("/(tabs)/modifier-commande" as any);
        }
      }}
      onBack={() => router.back()}
    />
  );
}
