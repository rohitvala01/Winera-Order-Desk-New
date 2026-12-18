import "./globals.css";
import "@/styles/modals.css";
import "@/styles/projects.css";
import "@/styles/project-detail.css";
import "@/styles/dashboard.css";
import "@/styles/calendar.css";
import "@/styles/performance.css";
import "@/styles/export.css";
import "@/styles/settings.css";
import "@/styles/login.css";
import "@/styles/dropdown.css";

export const metadata = {
  title: "Winera Order Desk",
  description: "One file per order. Every step signed. Winera International Pvt. Ltd.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Winera",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
};

export const viewport = {
  themeColor: "#151515",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Mulish:wght@400;500;600;700;800&family=IBM+Plex+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
