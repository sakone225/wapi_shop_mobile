import { Redirect } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

import AuthScreen from "@/screens/AuthScreen";
import SplashScreen from "@/screens/SplashScreen";

type AppState = "splash" | "auth" | "app";

export default function RootScreen() {
  const [appState, setAppState] = useState<AppState>("splash");

  if (appState === "app") {
    return <Redirect href="/(tabs)/home" />;
  }

  async function handleAuthSuccess(token: string, userData: any) {
    try {
      await SecureStore.setItemAsync("sw_token", token);
      await SecureStore.setItemAsync("sw_user", JSON.stringify(userData));
    } catch {}
    setAppState("app");
  }

  return (
    <View style={styles.root}>
      {appState === "splash" && (
        <SplashScreen onFinish={() => setAppState("auth")} />
      )}
      {appState === "auth" && <AuthScreen onAuthSuccess={handleAuthSuccess} />}
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
