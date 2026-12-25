/**
 * Raw token values for places that can't read CSS variables (PDF export, emails).
 * Mirrors docs/styling.md §3 and app/globals.css. Change all three together.
 */
export const color = {
  navy: { 50: "#EEF2F8", 100: "#D6E0EE", 200: "#AFC2DD", 300: "#7F9CC6", 400: "#4F74A8", 500: "#2C5288", 600: "#1E4273", 700: "#13315C", 800: "#0F2749", 900: "#0A1B33", 950: "#06101F" },
  amber: { 50: "#FEF6E9", 100: "#FDEBCB", 200: "#FAD79A", 300: "#F7C46A", 400: "#F2A93B", 500: "#E08F1A", 600: "#B87212", 700: "#8A5300", 800: "#6B4100", 900: "#4A2D00" },
  neutral: { 0: "#FFFFFF", 25: "#F7F8FA", 50: "#F1F3F6", 100: "#E4E8EE", 200: "#CDD4DE", 300: "#AAB4C3", 400: "#8290A4", 500: "#627085", 600: "#4A5668", 700: "#364152", 800: "#222C3B", 900: "#0E1A2B" },
  success: { solid: "#17784F", soft: "#E8F5EE" },
  danger: { solid: "#C2362B", soft: "#FCECEA" },
} as const;

export const brand = {
  trustNavy: color.navy[700],
  tickAmber: color.amber[400],
  ink: color.neutral[900],
  paper: color.neutral[25],
} as const;

export const font = { family: "Plus Jakarta Sans", weights: [400, 500, 600, 700, 800] } as const;
