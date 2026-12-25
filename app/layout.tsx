import type { Metadata, Viewport } from "next";

import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { isMock } from "@/lib/auth/mock-flag";
import { jakarta } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Shahkar Prep", template: "%s · Shahkar Prep" },
  description:
    "Timed IBA Karachi aptitude test mocks, topic practice and calculator-free drills. No Desmos? No problem.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F7F8FA" },
    { media: "(prefers-color-scheme: dark)", color: "#0A1322" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={jakarta.variable} suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <TooltipProvider delayDuration={300}>
            {isMock && (
              <p className="border-b bg-warning-soft px-4 py-1.5 text-center text-caption text-foreground">Mock data: nothing you do here is saved.</p>
            )}
            {children}
            <Toaster />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
