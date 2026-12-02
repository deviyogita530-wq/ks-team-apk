import { WebView } from "react-native-webview";
import { API_BASE } from "@/utils/apiBase";
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect, useState } from "react";
import { Platform, View, Modal, Text, Pressable, Image, PermissionsAndroid } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AuthProvider, useAuth } from "@/context/auth";
import { CartProvider } from "@/context/cart";
import Colors from "@/constants/colors";
import { requestNotificationPermission, showWelcomeNotification, startNotificationPoller, setIncomingCallListener, IncomingCallInvite } from "@/utils/notifications";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function KeyboardWrapper({ children }: { children: React.ReactNode }) {
  if (Platform.OS === "web") {
    return <>{children}</>;
  }
  const { KeyboardProvider } = require("react-native-keyboard-controller");
  return <KeyboardProvider>{children}</KeyboardProvider>;
}

function RootLayoutNav() {
  const { user } = useAuth();
  const [ringingCall, setRingingCall] = useState<IncomingCallInvite | null>(null);
  const [answeredCallUrl, setAnsweredCallUrl] = useState<string | null>(null);
  const [dismissedId, setDismissedId] = useState<string | null>(null);

  useEffect(() => {
    if (user?.id) startNotificationPoller(user.id);
    setIncomingCallListener((inv) => {
      if (inv && inv.id !== dismissedId && !answeredCallUrl) setRingingCall(inv);
      else if (!inv) setRingingCall(null);
    });
  }, [user?.id, dismissedId, answeredCallUrl]);

  const handleAcceptCall = async () => {
    if (!ringingCall || !user) return;
    if (Platform.OS === "android") {
      await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.CAMERA,
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      ]);
    }
    fetch(`${API_BASE}/api/call-invite/respond`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ calleeId: user.id, roomId: ringingCall.roomId, status: "accepted" }),
    }).catch(() => {});
    const url = `${API_BASE}/call-room?room=${ringingCall.roomId}&type=${ringingCall.type}&role=callee&name=${encodeURIComponent(ringingCall.callerName)}&avatar=${encodeURIComponent(ringingCall.callerAvatar || "")}`;
    setDismissedId(ringingCall.id);
    setRingingCall(null);
    setAnsweredCallUrl(url);
  };

  const handleDeclineCall = () => {
    if (!ringingCall || !user) return;
    fetch(`${API_BASE}/api/call-invite/respond`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ calleeId: user.id, roomId: ringingCall.roomId, status: "declined" }),
    }).catch(() => {});
    setDismissedId(ringingCall.id);
    setRingingCall(null);
  };

  return (
    <>
      <Modal visible={!!ringingCall} transparent animationType="fade">
        <View style={{ flex: 1, backgroundColor: "rgba(15,15,16,0.96)", justifyContent: "center", alignItems: "center", padding: 24 }}>
          {ringingCall?.callerAvatar ? (
            <Image source={{ uri: ringingCall.callerAvatar }} style={{ width: 104, height: 104, borderRadius: 52, borderWidth: 2, borderColor: "#e5a00d", marginBottom: 18 }} />
          ) : (
            <View style={{ width: 104, height: 104, borderRadius: 52, backgroundColor: "#232325", borderWidth: 2, borderColor: "#e5a00d", justifyContent: "center", alignItems: "center", marginBottom: 18 }}>
              <Text style={{ color: "#e5a00d", fontSize: 34, fontWeight: "600" }}>{(ringingCall?.callerName || "KS").slice(0, 2).toUpperCase()}</Text>
            </View>
          )}
          <Text style={{ color: "#ededed", fontSize: 22, fontWeight: "600" }}>{ringingCall?.callerName}</Text>
          <Text style={{ color: "#a1a1a6", fontSize: 15, marginTop: 6, marginBottom: 38 }}>
            {ringingCall?.type === "video" ? "Incoming video call" : "Incoming audio call"}
          </Text>
          <View style={{ flexDirection: "row", gap: 28 }}>
            <Pressable onPress={handleDeclineCall} style={{ backgroundColor: "#e5484d", paddingHorizontal: 28, paddingVertical: 14, borderRadius: 30 }}>
              <Text style={{ color: "#fff", fontSize: 16, fontWeight: "600" }}>Decline</Text>
            </Pressable>
            <Pressable onPress={handleAcceptCall} style={{ backgroundColor: "#4cc38a", paddingHorizontal: 28, paddingVertical: 14, borderRadius: 30 }}>
              <Text style={{ color: "#141415", fontSize: 16, fontWeight: "600" }}>Accept</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      <Modal visible={!!answeredCallUrl} animationType="slide" onRequestClose={() => setAnsweredCallUrl(null)}>
        <View style={{ flex: 1, backgroundColor: "#141415", paddingTop: 36 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingBottom: 10 }}>
            <Text style={{ color: "#ededed", fontSize: 16, fontWeight: "600" }}>KS Team Call</Text>
            <Pressable onPress={() => setAnsweredCallUrl(null)} style={{ backgroundColor: "#e5484d", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 }}>
              <Text style={{ color: "#fff", fontWeight: "600" }}>End Call</Text>
            </Pressable>
          </View>
          {answeredCallUrl ? (
            <WebView source={{ uri: answeredCallUrl }} style={{ flex: 1 }} javaScriptEnabled domStorageEnabled allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={false} mediaCapturePermissionGrantType="grant" />
          ) : null}
        </View>
      </Modal>
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Colors.dark.background } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(auth)" options={{ presentation: "modal" }} />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="product/[id]" options={{ presentation: "modal", animation: "slide_from_bottom" }} />
    </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    if (fontsLoaded && Platform.OS !== "web") {
      requestNotificationPermission().then((ok) => {
        if (ok) {
          setTimeout(() => showWelcomeNotification(), 2500);
          startNotificationPoller();
        }
      });
    }
    if (Platform.OS === "web" && fontsLoaded) {
      const perm = typeof Notification !== "undefined" ? Notification.permission : "default";
      if (perm === "granted") {
        setTimeout(() => showWelcomeNotification(), 2000);
      }
    }
  }, [fontsLoaded]);

  if (!fontsLoaded && !fontError) {
    return <View style={{ flex: 1, backgroundColor: "#141415" }} />;
  }

  return (
    <SafeAreaProvider style={{ backgroundColor: "#141415" }}>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <CartProvider>
              <GestureHandlerRootView style={{ flex: 1 }}>
                <KeyboardWrapper>
                  <RootLayoutNav />
                </KeyboardWrapper>
              </GestureHandlerRootView>
            </CartProvider>
          </AuthProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
