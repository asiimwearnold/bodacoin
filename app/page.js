import BodaPreview from "./components/BodaPreview";
import { tenants } from "../lib/tenants";

export default function HomePage() {
  return <BodaPreview tenants={tenants} />;
}
