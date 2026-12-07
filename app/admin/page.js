import AdminDashboard from "./dashboard";

export const metadata = {
  title: "BODA Admin | Testnet Preview",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminDashboard />;
}
