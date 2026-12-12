export const ADMIN_EMAIL = (
  import.meta.env.VITE_ADMIN_EMAIL || "marckonindia@gmail.com"
).toLowerCase();

export const isAdminUser = (email) =>
  (email || "").toLowerCase() === ADMIN_EMAIL;

export const VENUE_CATEGORIES = [
  { value: "gym", label: "Gym & Fitness Studio" },
  { value: "salon", label: "Salon & Aesthetic Clinic" },
  { value: "cafe", label: "Specialty Cafe & Restaurant" },
  { value: "clinic", label: "Dental / Healthcare Clinic" },
  { value: "coworking", label: "Coworking & Corporate Lobby" },
  { value: "retail", label: "Premium Retail / Showroom" },
];

export const BRAND_CATEGORIES = [
  { value: "gym", label: "Gym / Fitness Center" },
  { value: "supplement", label: "Health Supplements & Nutrition" },
  { value: "salon", label: "Salon / Grooming / Skincare" },
  { value: "cafe", label: "Food, Beverage & Cafe" },
  { value: "clinic", label: "Dental / Medical / Wellness" },
  { value: "apparel", label: "Sportswear & Lifestyle Retail" },
  { value: "fintech", label: "Finance, Real Estate & Education" },
];

export const TOTAL_SLOTS = 8;
export const SLOT_DURATION_SEC = 15;
export const LIVE_THRESHOLD_MS = 12_000;
export const LOCAL_PLAY_GRACE_MS = 30 * 60 * 1000; // 30 mins max assumption for sudden hard power-off without Wi-Fi

export function getStandeeStatus(screen, nowMs = Date.now()) {
  if (!screen) {
    return {
      state: "powered_off",
      isWifiLive: false,
      isPowerOn: false,
      powerLabel: "Power: OFF",
      wifiLabel: "Wi-Fi: Offline",
    };
  }

  const lastMs = screen.last_heartbeat
    ? new Date(screen.last_heartbeat).getTime()
    : 0;
  const ageMs = lastMs > 0 ? nowMs - lastMs : Number.POSITIVE_INFINITY;
  const hasRecentHeartbeat =
    Number.isFinite(ageMs) && ageMs <= LIVE_THRESHOLD_MS;

  if (screen.is_online && hasRecentHeartbeat) {
    return {
      state: "live",
      isWifiLive: true,
      isPowerOn: true,
      powerLabel: "Power: ON",
      wifiLabel: "Wi-Fi: Live",
    };
  }

  // Power is ON and app was not closed/unplugged, within 30-min offline playback window
  if (screen.power_state === "on" && ageMs <= LOCAL_PLAY_GRACE_MS) {
    return {
      state: "wifi_disconnected",
      isWifiLive: false,
      isPowerOn: true,
      powerLabel: "Power: ON (Playing Locally)",
      wifiLabel: "Wi-Fi: Disconnected",
    };
  }

  return {
    state: "powered_off",
    isWifiLive: false,
    isPowerOn: false,
    powerLabel: "Power: OFF",
    wifiLabel: "Wi-Fi: Offline",
  };
}

export function isScreenLive(screen, nowMs = Date.now()) {
  return getStandeeStatus(screen, nowMs).isWifiLive;
}

export function extractStoragePath(publicUrl) {
  if (!publicUrl) return null;
  const marker = "/storage/v1/object/public/creatives/";
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(publicUrl.slice(idx + marker.length));
}
