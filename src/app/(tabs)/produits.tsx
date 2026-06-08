// src/app/(tabs)/produits.tsx
import ProductsScreen from "@/screens/ProductsScreen";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";

export default function ProduitsTab() {
  const [token, setToken] = useState<string | null>(null); // null = pas encore chargé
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

  // ⏳ Attendre que le token soit chargé avant de monter ProductsScreen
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
    <ProductsScreen
      token={token}
      user={user}
      onNavigate={(screen) => {
        if (screen === "produits/nouveau")
          router.push("/(tabs)/ajout-produit" as any);
        else if (screen.startsWith("produits/"))
          router.push("/(tabs)/modifier-produit" as any);
      }}
      onBack={() => router.back()}
    />
  );
}
