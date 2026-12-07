export default function manifest() {
  return {
    id: "/",
    name: "Boda Coin",
    short_name: "BODA",
    description: "View your BODA wallet on the Sepolia test network.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#fafbf8",
    theme_color: "#19462f",
    orientation: "portrait",
    icons: [
      { src: "/icons/boda-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/boda-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/boda-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
