export const darkColors = {
  background: "#08080E",
  surface: "#111119",
  elevated: "rgba(255,255,255,0.08)",
  border: "rgba(255,255,255,0.06)",
  inputBorder: "rgba(255,255,255,0.04)",
  switchBg: "rgba(255,255,255,0.12)",
  text: "#F8F8F5",
  muted: "rgba(255,255,255,0.35)",
  subtext: "rgba(255,255,255,0.50)",
  amber: "#F59E0B",
  amberBright: "#FBBF24",
  amberDim: "rgba(245,158,11,0.22)",
  amberGlow: "rgba(245,158,11,0.28)",
  activeBanner: "rgba(245,158,11,0.12)",
  pillBackground: "rgba(255,255,255,0.06)",
  blue: "#60A5FA",
  destructive: "#EF4444",
  live: "#F87171",
  liveDot: "#EF4444",
  success: "#10B981",
  successDim: "rgba(16,185,129,0.22)",
  doneSurface: "#0A1A12",
  doneBorder: "rgba(16,185,129,0.3)",
  bgOverlay: "#000000cc",
};

export const lightColors = {
  background: "#F5F4F1",
  surface: "#FFFFFF",
  elevated: "rgba(0,0,0,0.06)",
  border: "rgba(0,0,0,0.08)",
  inputBorder: "rgba(0,0,0,0.04)",
  switchBg: "rgba(0,0,0,0.12)",
  text: "#111111",
  muted: "rgba(0,0,0,0.35)",
  subtext: "rgba(0,0,0,0.50)",
  amber: "#D97706",
  amberBright: "#FBBF24",
  amberDim: "rgba(217,119,6,0.22)",
  amberGlow: "rgba(217,119,6,0.28)",
  activeBanner: "rgba(217,119,6,0.12)",
  pillBackground: "rgba(0,0,0,0.06)",
  blue: "#2563EB",
  destructive: "#DC2626",
  live: "#DC2626",
  liveDot: "#EF4444",
  success: "#10B981",
  successDim: "rgba(16,185,129,0.22)",
  doneSurface: "#E8F5EF",
  doneBorder: "rgba(16,185,129,0.35)",
  bgOverlay: "#00000066",
};

/** Primary CTA fill: top → bottom (dark theme) */
export const amberGradientDark = ["#FBBF24", "#F59E0B"] as const;
/** Primary CTA fill: top → bottom (light theme) */
export const amberGradientLight = ["#FE9A00", "#D97706"] as const;

export const primaryButtonLabelDark = "#08080E";
export const primaryButtonLabelLight = "#FFFFFF";

export const fonts = {
  display: "BebasNeue_400Regular",
  body: "DMSans_400Regular",
  bodyMedium: "DMSans_500Medium",
  bodySemi: "DMSans_600SemiBold",
  mono: "IBMPlexMono_400Regular",
  monoMedium: "IBMPlexMono_500Medium",
  monoBold: "IBMPlexMono_700Bold",
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  icon: 22,
  hero: 22,
};

export const spacing = {
  screenPadding: 20,
  cardPadding: 16,
  sectionGap: 24,
  itemGap: 12,
};

export type ColorScheme = typeof darkColors;
