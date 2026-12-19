import "./globals.css";
import { DM_Sans, Manrope } from "next/font/google";
import Providers from "./providers";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-manrope",
  display: "swap",
});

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
    <html lang="en" className={`${dmSans.variable} ${manrope.variable}`}>
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
