export const WALLET_BRANDS = [
  {
    id: "brand:cash",
    logoId: null,
    label: "Cash",
    shortName: "Cash",
    monogram: "₱",
    defaultColor: "#064E3B",
    badgeBg: "#064E3B",
    source: null,
  },
  {
    id: "brand:gcash",
    logoId: "logo:gcash",
    label: "GCash",
    shortName: "GCash",
    monogram: "G",
    defaultColor: "#007DFE",
    badgeBg: "#007DFE",
    source: require("../../assets/brands/gcash.png"),
  },
  {
    id: "brand:maya",
    logoId: "logo:maya",
    label: "Maya",
    shortName: "Maya",
    monogram: "M",
    defaultColor: "#0F9D58",
    badgeBg: "#0F9D58",
    source: require("../../assets/brands/maya.png"),
  },
  {
    id: "brand:maribank",
    logoId: "logo:maribank",
    label: "MariBank",
    shortName: "MariBank",
    monogram: "MB",
    defaultColor: "#EA580C",
    badgeBg: "#EA580C",
    source: require("../../assets/brands/maribank.png"),
  },
  {
    id: "brand:gotyme",
    logoId: "logo:gotyme",
    label: "GoTyme",
    shortName: "GoTyme",
    monogram: "GT",
    defaultColor: "#0D9488",
    badgeBg: "#0D9488",
    source: require("../../assets/brands/gotyme_blue.png"),
  },
  {
    id: "brand:bpi",
    logoId: "logo:bpi",
    label: "BPI",
    shortName: "BPI",
    monogram: "BPI",
    defaultColor: "#B11116",
    badgeBg: "#B11116",
    source: require("../../assets/brands/bpi.png"),
  },
  {
    id: "brand:bdo",
    logoId: "logo:bdo",
    label: "BDO",
    shortName: "BDO",
    monogram: "BDO",
    defaultColor: "#0033A0",
    badgeBg: "#0033A0",
    source: require("../../assets/brands/bdo.png"),
  },
  {
    id: "brand:unionbank",
    logoId: "logo:unionbank",
    label: "UnionBank",
    shortName: "UnionBank",
    monogram: "UB",
    defaultColor: "#EA580C",
    badgeBg: "#EA580C",
    source: null,
  },
  {
    id: "brand:metrobank",
    logoId: "logo:metrobank",
    label: "Metrobank",
    shortName: "Metrobank",
    monogram: "MT",
    defaultColor: "#1D4ED8",
    badgeBg: "#1D4ED8",
    source: null,
  },
  {
    id: "brand:cimb",
    logoId: "logo:cimb",
    label: "CIMB Bank",
    shortName: "CIMB",
    monogram: "CIMB",
    defaultColor: "#141214",
    badgeBg: "#141214",
    source: require("../../assets/brands/cimb.png"),
  },
  {
    id: "brand:savings",
    logoId: null,
    label: "Savings",
    shortName: "Savings",
    monogram: "SAV",
    defaultColor: "#0F294A",
    badgeBg: "#0F294A",
    source: null,
  },
];

// Only brands that actually have a logo image attached will show up in the logo picker
export const BRAND_LOGO_OPTIONS = WALLET_BRANDS.filter((b) =>
  Boolean(b.source),
).map((b) => ({
  id: b.logoId,
  brandId: b.id,
  label: b.label,
  shortName: b.shortName,
  source: b.source,
}));

const BRAND_MAP = WALLET_BRANDS.reduce((acc, brand) => {
  acc[brand.id] = brand;
  if (brand.logoId) {
    acc[brand.logoId] = brand;
  }
  return acc;
}, {});

export function isBrandIcon(iconValue) {
  return (
    typeof iconValue === "string" &&
    (iconValue.startsWith("brand:") || iconValue.startsWith("logo:"))
  );
}

export function getBrandMeta(iconValue) {
  if (!isBrandIcon(iconValue)) return null;
  return BRAND_MAP[iconValue] || null;
}
