// Values from the abii-mobile-design skill (web .learner-theme tokens).
export const colors = {
  background: "#FFF9FC",
  secondarySurface: "#FFE8EF",
  primary: "#F8769C",
  primaryActive: "#D9547D",
  primaryForeground: "#FFFFFF",
  surface: "#FFFFFF",
  surfaceHover: "#FFF1F5",
  foreground: "#30262B",
  muted: "#6F5964",
  border: "#E8DDE1",
  successBg: "#EAF8F0",
  successText: "#245E45",
  errorBg: "#FFF0EF",
  errorText: "#8A3535",
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;
export const radius = { control: 12, card: 16, pill: 999 } as const;
export const fonts = { regular: "Onest_400Regular", semibold: "Onest_600SemiBold", bold: "Onest_700Bold" } as const;

export const type = {
  heading: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 26, color: colors.foreground },
  body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: colors.foreground },
  muted: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: colors.muted },
  label: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 19, color: colors.foreground },
} as const;
