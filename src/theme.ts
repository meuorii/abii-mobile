// Values from the abii-mobile-design skill (web .learner-theme tokens, spacing from the approved mockups).
export const colors = {
  background: "#FFF9FC",
  secondarySurface: "#FFE8EF",
  primary: "#F8769C",
  primaryHover: "#EC658D",
  primaryActive: "#D9547D",
  primaryForeground: "#FFFFFF",
  onBlush: "#A33156",
  surface: "#FFFFFF",
  surfaceHover: "#FFF1F5",
  foreground: "#30262B",
  muted: "#6F5964",
  border: "#E8DDE1",
  successBg: "#EAF8F0",
  successText: "#245E45",
  warningBg: "#FFF7E5",
  warningText: "#775315",
  errorBg: "#FFF0EF",
  errorText: "#8A3535",
  scrim: "rgba(48,38,43,0.4)",
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { control: 16, select: 20, card: 24, sheet: 32, pill: 999 } as const;
export const sizes = { control: 52, touch: 48, hero: 224 } as const;
export const fonts = { regular: "Onest_400Regular", semibold: "Onest_600SemiBold", bold: "Onest_700Bold", wordmark: "CuteDino" } as const;

export const shadows = {
  card: { boxShadow: "0 8px 24px rgba(48,38,43,0.06)" },
  floating: { boxShadow: "0 12px 32px rgba(48,38,43,0.12)" },
} as const;

export const type = {
  eyebrow: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, color: colors.onBlush },
  display: { fontFamily: fonts.bold, fontSize: 34, lineHeight: 39, letterSpacing: -0.85, color: colors.foreground },
  heading: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 26, color: colors.foreground },
  section: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 23, color: colors.foreground },
  body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: colors.foreground },
  muted: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: colors.muted },
  label: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 19, color: colors.foreground },
  helper: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, color: colors.muted },
} as const;
