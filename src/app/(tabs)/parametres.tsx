// src/app/(tabs)/personnaliser.tsx
import PersonnaliserScreen from "@/screens/PersonnaliserScreen";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";

export default function PersonnaliserTab() {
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

  if (token === null) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#F5FBF8",
        }}
      >
        <ActivityIndicator size="large" color="#1EB980" />
      </View>
    );
  }

  return (
    <PersonnaliserScreen
      token={token}
      user={user}
      onBack={() => router.back()}
      onNavigate={(screen) => {
        switch (screen) {
          case "dashboard":
            router.push("/(tabs)");
            break;
          default:
            console.log("navigate →", screen);
        }
      }}
    />
  );
}
