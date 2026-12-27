import Dashboard from "./dashboard";
import "./dashboard.css";
import "./live.css";

export const metadata = {
  title: "จัดการเว็บไซต์ | Lifestyle Estate",
  robots: { index: false, follow: false },
};
export default function AdminPage() {
  return (
    <div className="console" lang="th">
      <Dashboard />
    </div>
  );
}
