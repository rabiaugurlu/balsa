import type { Metadata, Viewport } from "next";
import "@fontsource-variable/figtree";
import "@fontsource-variable/ysabeau";
import { THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Balsa Yoga & Pilates, Portland", template: "%s | Balsa Yoga & Pilates" },
  description: "Reformer pilates and yoga in small groups. A concept studio by Rabia Uğurlu.",
  // Hidden from search engines on purpose: someone looking for a real studio should not find an invented one.
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: "#26362b" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /></head>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:block focus:bg-card focus:p-4 focus:text-ink">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
