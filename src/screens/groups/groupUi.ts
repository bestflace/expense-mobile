import { StyleSheet } from "react-native";

export const GREEN = "#4EECA5";
export const GREEN_DARK = "#10B981";
export const GREEN_SOFT = "rgba(78,236,165,0.18)";
export const RED = "#EF4444";
export const ORANGE = "#F59E0B";

export const WALLET_ICON_OPTIONS = [
  "wallet-outline",
  "card-outline",
  "cash-outline",
  "home-outline",
  "business-outline",
  "briefcase-outline",
  "sparkles-outline",
  "shield-checkmark-outline",
] as const;

export const CATEGORY_ICON_OPTIONS = [
  "fast-food-outline",
  "cart-outline",
  "car-outline",
  "home-outline",
  "medkit-outline",
  "school-outline",
  "game-controller-outline",
  "gift-outline",
  "cash-outline",
  "trending-up-outline",
] as const;

export const COLOR_OPTIONS = [
  "#4EECA5",
  "#22C55E",
  "#14B8A6",
  "#38BDF8",
  "#818CF8",
  "#A78BFA",
  "#F97316",
  "#F43F5E",
  "#F59E0B",
  "#64748B",
];

export function getGroupUi(isDark: boolean) {
  return !isDark
    ? {
        bg: "#F3F6F5",
        bg2: "#EAFBF3",
        card: "#FFFFFF",
        card2: "#F8FAFC",
        input: "#EEF3F1",
        text: "#0F172A",
        muted: "rgba(15,23,42,0.58)",
        subtle: "rgba(15,23,42,0.38)",
        border: "rgba(15,23,42,0.08)",
        soft: "rgba(15,23,42,0.04)",
        overlay: "rgba(2,6,23,0.45)",
        primary: GREEN,
        primaryText: "#063B2B",
        danger: RED,
        warning: ORANGE,
        success: GREEN_DARK,
      }
    : {
        bg: "#020617",
        bg2: "#071A16",
        card: "rgba(15,23,42,0.96)",
        card2: "rgba(30,41,59,0.82)",
        input: "rgba(30,41,59,0.92)",
        text: "rgba(248,250,252,0.98)",
        muted: "rgba(148,163,184,0.86)",
        subtle: "rgba(148,163,184,0.58)",
        border: "rgba(148,163,184,0.25)",
        soft: "rgba(148,163,184,0.10)",
        overlay: "rgba(2,6,23,0.72)",
        primary: GREEN,
        primaryText: "#063B2B",
        danger: "#F97373",
        warning: "#FBBF24",
        success: GREEN,
      };
}

export function getShadow(isDark: boolean) {
  return isDark ? commonStyles.darkShadow : commonStyles.shadow;
}

export function getErrMsg(e: any) {
  return (
    e?.response?.data?.message ||
    e?.response?.data?.error ||
    e?.message ||
    "Có lỗi xảy ra"
  );
}

export function normalizeIcon(
  icon?: string | null,
  fallback = "wallet-outline",
) {
  return icon && typeof icon === "string" ? icon : fallback;
}

export function normalizeColor(color?: string | null, fallback = GREEN) {
  return color && typeof color === "string" ? color : fallback;
}

export const commonStyles = StyleSheet.create({
  root: {
    flex: 1,
  },
  page: {
    flex: 1,
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    paddingHorizontal: 16,
  },
  backBtn: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  h1: {
    marginTop: 8,
    fontFamily: "Faustina_700Bold",
    fontSize: 23,
    letterSpacing: -0.2,
  },
  h2: {
    marginTop: 4,
    fontFamily: "Faustina_400Regular",
    fontSize: 13,
    lineHeight: 18,
  },
  card: {
    marginTop: 14,
    borderRadius: 22,
    padding: 14,
    borderWidth: 1,
  },
  sectionTitle: {
    marginTop: 20,
    marginBottom: 10,
    fontFamily: "Faustina_700Bold",
    fontSize: 16,
  },
  label: {
    marginTop: 12,
    fontFamily: "Faustina_700Bold",
    fontSize: 13,
  },
  input: {
    marginTop: 8,
    borderRadius: 16,
    height: 46,
    paddingHorizontal: 14,
    justifyContent: "center",
    borderWidth: 1,
    fontFamily: "Faustina_500Medium",
    fontSize: 14,
  },
  textArea: {
    marginTop: 8,
    borderRadius: 16,
    minHeight: 110,
    paddingHorizontal: 14,
    paddingTop: 12,
    borderWidth: 1,
    fontFamily: "Faustina_500Medium",
    fontSize: 14,
  },
  primaryBtn: {
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  primaryBtnText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13.5,
    color: "#063B2B",
  },
  secondaryBtn: {
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnText: {
    fontFamily: "Faustina_700Bold",
    fontSize: 13.5,
  },
  shadow: {
    shadowColor: "#0F172A",
    shadowOpacity: 0.09,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  darkShadow: {
    shadowColor: "#000",
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
});
