import DashboardScreen from "@/screens/DashboardScreen";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useEffect, useState } from "react";

export default function HomeScreen() {
  const [token, setToken] = useState<string>("");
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
        setToken(t || "");
        setUser(u ? JSON.parse(u) : null);
      } catch {}
    }
    load();
  }, []);

  function handleNavigate(screen: string) {
    switch (screen) {
      case "produits":
      case "produits/nouveau":
        router.push("/(tabs)/produits");
        break;
      case "commandes":
        router.push("/(tabs)/commandes");
        break;
      case "conversations":
        router.push("/(tabs)/conversations");
        break;
      case "parametres":
        router.push("/(tabs)/parametres");
        break;
      default:
        console.log("navigate →", screen);
    }
  }

  return (
    <DashboardScreen
      token={token}
      user={user}
      onNavigate={handleNavigate}
      onLogout={async () => {
        await SecureStore.deleteItemAsync("sw_token");
        await SecureStore.deleteItemAsync("sw_user");
        router.replace("/");
      }}
    />
  );
}
