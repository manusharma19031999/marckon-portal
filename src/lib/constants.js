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

// Standee is Live ONLY if is_online is true AND a heartbeat arrived within the last 12 seconds
export const LIVE_THRESHOLD_MS = 12_000;

export function isScreenLive(screen, nowMs = Date.now()) {
  if (!screen || !screen.is_online || !screen.last_heartbeat) return false;
  const lastMs = new Date(screen.last_heartbeat).getTime();
  return Number.isFinite(lastMs) && nowMs - lastMs <= LIVE_THRESHOLD_MS;
}

export function extractStoragePath(publicUrl) {
  if (!publicUrl) return null;
  const marker = "/storage/v1/object/public/creatives/";
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(publicUrl.slice(idx + marker.length));
}
