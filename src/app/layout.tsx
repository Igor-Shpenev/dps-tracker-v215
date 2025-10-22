import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import ClientBody from "./ClientBody";

const inter = Inter({ subsets: ["latin", "cyrillic"] });

export const metadata: Metadata = {
  title: "ДПС Трекер - Знай, где стоят",
  description: "Онлайн карта с местоположением ДПС, ДТП и других событий на дорогах. Создавайте маршруты и получайте уведомления в Telegram.",
  keywords: "ДПС, ДТП, карта, дорога, навигация, маршруты, Telegram, уведомления",
  authors: [{ name: "ДПС Трекер" }],
  creator: "ДПС Трекер",
  publisher: "ДПС Трекер",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  applicationName: "ДПС Трекер",
  appleWebApp: {
    capable: true,
    title: "ДПС Трекер",
    statusBarStyle: "default",
  },
  openGraph: {
    title: "ДПС Трекер - Знай, где стоят",
    description: "Онлайн карта с местоположением ДПС, ДТП и других событий на дорогах",
    type: "website",
    locale: "ru_RU",
  },
  twitter: {
    card: "summary",
    title: "ДПС Трекер",
    description: "Онлайн карта с местоположением ДПС, ДТП и других событий на дорогах",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru" className="h-full">
      <head>
        {/* PWA манифест */}
        <link rel="manifest" href="/manifest.json" />

        {/* Фавиконы */}
        <link rel="icon" href="/favicon-dps.svg" type="image/svg+xml" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />

        {/* Мета теги для PWA */}
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="ДПС Трекер" />

        {/* Стартовые экраны для iOS */}
        <link
          rel="apple-touch-startup-image"
          href="/splash-screens/apple-splash-2048-2732.jpg"
          media="(device-width: 1024px) and (device-height: 1366px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)"
        />
        <link
          rel="apple-touch-startup-image"
          href="/splash-screens/apple-splash-1668-2224.jpg"
          media="(device-width: 834px) and (device-height: 1112px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)"
        />
        <link
          rel="apple-touch-startup-image"
          href="/splash-screens/apple-splash-1536-2048.jpg"
          media="(device-width: 768px) and (device-height: 1024px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)"
        />
        <link
          rel="apple-touch-startup-image"
          href="/splash-screens/apple-splash-1125-2436.jpg"
          media="(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)"
        />
        <link
          rel="apple-touch-startup-image"
          href="/splash-screens/apple-splash-1242-2208.jpg"
          media="(device-width: 414px) and (device-height: 736px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)"
        />
        <link
          rel="apple-touch-startup-image"
          href="/splash-screens/apple-splash-750-1334.jpg"
          media="(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)"
        />
        <link
          rel="apple-touch-startup-image"
          href="/splash-screens/apple-splash-640-1136.jpg"
          media="(device-width: 320px) and (device-height: 568px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)"
        />
      </head>
      <body className={`${inter.className} h-full antialiased`}>
        <ClientBody>{children}</ClientBody>
      </body>
    </html>
  );
}
