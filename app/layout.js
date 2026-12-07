import "./globals.css";
import Providers from "./providers";

export const metadata = {
  title: "Boda Coin · Sepolia",
  description: "View the Boda Coin balance and sandbox previews on Ethereum Sepolia.",
  robots: { index: false, follow: false },
  icons: {
    icon: [{ url: "/icons/boda-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/boda-192.png", sizes: "192x192", type: "image/png" }],
  },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "BODA" },
};

export const viewport = {
  themeColor: "#19462f",
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
