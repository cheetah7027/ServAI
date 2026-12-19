import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ServAIProvider } from "@/lib/store";
import { AppShell } from "@/components/app-shell";
import { PwaRegister } from "@/components/pwa-register";

export const metadata: Metadata = {
  title: "Serv AI — Back-of-House OS for Indian Cafés",
  description:
    "AI-native, zero-typing Back-of-House intelligence layer for Indian specialty cafés. Hinglish voice stock counts, GST bill OCR, @ServAI ops chat, and live margin protection.",
  icons: {
    icon: "/serv-logo.svg",
    apple: "/serv-logo.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Serv AI",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#F4F9F9",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Advent+Pro:ital,wght@0,100..900;1,100..900&family=TikTok+Sans:opsz,wght@12..36,300..900&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-canvas text-ink font-sans antialiased">
        <ServAIProvider>
          <AppShell>{children}</AppShell>
          <PwaRegister />
        </ServAIProvider>
      </body>
    </html>
  );
}
