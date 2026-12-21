import type { Metadata, Viewport } from "next";
import { Geologica, Onest } from "next/font/google";
import { config as faConfig } from "@fortawesome/fontawesome-svg-core";
import "@fortawesome/fontawesome-svg-core/styles.css";
import { Toaster } from "@/components/ui/toaster";
import "./globals.css";

// Font Awesome CSS is imported above; do not inject it again at runtime.
faConfig.autoAddCss = false;

// The stand-in fonts shown until these load are defined in globals.css: the generated ones
// ignore font weight, so bold text would change its width and wrap differently.
const onest = Onest({ variable: "--font-onest", subsets: ["latin", "cyrillic"], adjustFontFallback: false });
const geologica = Geologica({
  variable: "--font-geologica",
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600", "700"],
  adjustFontFallback: false,
});

// Absolute address for link previews; on Vercel Next.js falls back to the deployment URL.
const siteUrl = process.env.BETTER_AUTH_URL;

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  title: { default: "Formpad", template: "%s | Formpad" },
  description: "Forms that feel like writing a document. Build, share, collect answers.",
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${onest.variable} ${geologica.variable} antialiased`}>
      <body className="min-h-dvh">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
