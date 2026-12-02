import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { API_BASE } from "./apiBase";

const LOGO_URL = "https://ik.imagekit.io/4zmpky377/1000106045-removebg-preview.png";

if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

let cachedPerm: string = "default";

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === "web") {
    if (typeof window === "undefined" || !("Notification" in window)) return false;
    if (Notification.permission === "granted") { cachedPerm = "granted"; return true; }
    const res = await Notification.requestPermission();
    cachedPerm = res;
    return res === "granted";
  }
  try {
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "KS Team Notifications",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#e5a00d",
      });
    }
    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;
    if (existing !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    cachedPerm = finalStatus;
    return finalStatus === "granted";
  } catch {
    return false;
  }
}

export function getNotificationPermission(): string {
  if (Platform.OS === "web") {
    if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
    return Notification.permission;
  }
  return cachedPerm;
}

export async function showNotification(title: string, options?: { body?: string; icon?: string }) {
  if (Platform.OS === "web") {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "granted") return;
    try {
      new Notification(title, { body: options?.body, icon: options?.icon || LOGO_URL, badge: LOGO_URL });
    } catch {}
    return;
  }
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body: options?.body || "", sound: true },
      trigger: null,
    });
  } catch {}
}

export function showWelcomeNotification() {
  showNotification("KS Team", {
    body: "You are caught up. Check Store and Chat for updates",
  });
}

export function showCartNotification(productName: string) {
  showNotification("Added to Cart", {
    body: `${productName} added to your cart`,
  });
}

export type IncomingCallInvite = {
  id: string;
  roomId: string;
  callerId: string;
  callerName: string;
  callerAvatar: string;
  calleeId: string;
  type: "audio" | "video";
};

let pollerStarted = false;
let activeUserId: string | number | undefined = undefined;
let lastServerTime = 0;
const seenIds = new Set<string>();
let onIncomingCallCb: ((inv: IncomingCallInvite | null) => void) | null = null;

export function setIncomingCallListener(cb: (inv: IncomingCallInvite | null) => void) {
  onIncomingCallCb = cb;
}

export function startNotificationPoller(userId?: string | number) {
  if (userId) activeUserId = userId;
  if (pollerStarted) return;
  pollerStarted = true;
  setInterval(async () => {
    try {
      if (!API_BASE) return;
      const url = `${API_BASE}/api/notifications/feed?since=${lastServerTime}${activeUserId ? `&userId=${activeUserId}` : ""}`;
      const res = await fetch(url);
      if (!res.ok) return;
      const data = await res.json();
      if (data?.now) lastServerTime = data.now;
      if (onIncomingCallCb) {
        onIncomingCallCb(data?.incomingCall || null);
      }
      for (const n of data?.notifications || []) {
        if (!seenIds.has(n.id)) {
          seenIds.add(n.id);
          showNotification(n.title, { body: n.body });
        }
      }
    } catch {}
  }, 4000);
}
