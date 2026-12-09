export const ADMIN_EMAIL = (import.meta.env.VITE_ADMIN_EMAIL || "")
  .toLowerCase()
  .trim();

export const isAdminUser = (email) => {
  if (!email || !ADMIN_EMAIL) return false;
  return email.toLowerCase().trim() === ADMIN_EMAIL;
};

export const CATEGORIES = [
  "supplements",
  "gym",
  "cafe",
  "beverages",
  "clinic",
  "healthcare",
  "apparel",
  "electronics",
  "real_estate",
  "education",
  "other",
];
