import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "hp",
  description: "韩语播客，锁屏不断播",
  manifest: "/manifest.json?v=2",
  icons: {
    icon: [
      { url: "/icon-180.png?v=2", sizes: "180x180", type: "image/png" },
      { url: "/icon-512.png?v=2", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icon-180.png?v=2", sizes: "180x180", type: "image/png" }],
    shortcut: "/icon-180.png?v=2",
  },
  appleWebApp: { capable: true, title: "hp", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f7f5" },
    { media: "(prefers-color-scheme: dark)", color: "#0e0f11" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh" className="h-full">
      <body className="h-full antialiased">
        <div id="splash" aria-hidden="true">
          <svg viewBox="0 0 7 7" fill="#cb7c5e">
            <rect x="0" y="0" width="1" height="6" />
            <rect x="1" y="2" width="1" height="1" />
            <rect x="2" y="2" width="1" height="4" />
            <rect x="4" y="2" width="3" height="1" />
            <rect x="4" y="2" width="1" height="5" />
            <rect x="6" y="2" width="1" height="3" />
            <rect x="4" y="4" width="3" height="1" />
          </svg>
        </div>
        {children}
      </body>
    </html>
  );
}
