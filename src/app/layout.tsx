import type { Metadata, Viewport } from "next";
import { Azeret_Mono, Barlow, Barlow_Condensed } from "next/font/google";
import { AISettingsProvider } from "@/lib/ai-settings";
import { ThemeKeeper, themeInitScript } from "@/components/kit/theme-toggle";
import "./globals.css";

const display = Barlow_Condensed({ variable: "--font-condensed", subsets: ["latin"], weight: ["500", "600", "700"] });
const body = Barlow({ variable: "--font-body", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const code = Azeret_Mono({ variable: "--font-code", subsets: ["latin"] });

const url = "https://flowpilot-ai-69w.pages.dev";
const title = "FlowPilot AI — AI inbox agent that automates triage";
const description = "An AI inbox agent that cuts manual triage: it classifies, extracts, scores and drafts replies for leads and support emails, with a human in the loop. Built demo by Akshay Kumar, AI engineer.";

export const metadata: Metadata = {
  metadataBase: new URL(url),
  title,
  description,
  alternates: { canonical: "/" },
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/favicon.ico" }] },
  openGraph: { type: "website", url, title, description, siteName: title, images: [{ url: url + "/og.png", width: 1200, height: 630, alt: title }] },
  twitter: { card: "summary_large_image", title, description, images: [url + "/og.png"] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#0d1b27" }, { media: "(prefers-color-scheme: dark)", color: "#03080f" }],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${code.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        {/* Keep this in <body>: a hand-written <head> here made React hydrate <body> from inside <head> on some loads. */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <ThemeKeeper />
        <AISettingsProvider>{children}</AISettingsProvider>
      </body>
    </html>
  );
}
