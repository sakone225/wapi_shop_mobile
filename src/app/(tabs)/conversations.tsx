/**
 * WapiShop — src/app/(tabs)/conversations.tsx
 *
 * Orchestre ConversationsScreen (liste) → ConversationScreen (thread)
 * Navigation locale sans stack supplémentaire, style cohérent.
 *
 * FIXES:
 *  - TypeError: Cannot read property 'whatsapp_from' of undefined
 *    → contact capturé dans une const locale avant le render
 *    → onContactDeleted ne rappelle plus onBack (double setState évité)
 */

import ConversationScreen from "@/screens/ConversationScreen";
import type { Contact } from "@/screens/ConversationsScreen";
import ConversationsScreen from "@/screens/ConversationsScreen";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";

export default function ConversationsTab() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);

  // Contact sélectionné → bascule vers le thread
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);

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

  const handleSelectContact = useCallback((contact: Contact) => {
    setSelectedContact(contact);
  }, []);

  const handleBack = useCallback(() => {
    setSelectedContact(null);
  }, []);

  // onContactDeleted : on réinitialise le contact sélectionné.
  // On ne rappelle PAS onBack pour éviter un double setState qui
  // provoquerait le re-render de ConversationScreen avec contact=null.
  const handleContactDeleted = useCallback(() => {
    setSelectedContact(null);
  }, []);

  // ⏳ Attendre le token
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

  // ── Thread d'un contact ──────────────────────────────────────────────────
  // On vérifie selectedContact !== null ET on le capture dans une const locale
  // pour garantir que TypeScript et React utilisent la valeur stable
  // même si un setState concurrent tente de la remettre à null.
  if (selectedContact !== null) {
    const contact: Contact = selectedContact;

    return (
      <ConversationScreen
        contact={contact}
        token={token}
        onBack={handleBack}
        onContactDeleted={handleContactDeleted}
      />
    );
  }

  // ── Liste des contacts ───────────────────────────────────────────────────
  return (
    <ConversationsScreen
      token={token}
      user={user}
      onSelectContact={handleSelectContact}
      onBack={() => router.back()}
    />
  );
}
