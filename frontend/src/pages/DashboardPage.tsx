import { useAuth } from "../context/AuthContext";

export default function DashboardPage() {
  const { user } = useAuth();
  return (
    <div>
      <h2>Welcome, {user?.name}</h2>
      <div className="card">
        <p>You're signed in as <strong>{user?.role}</strong>.</p>
        <p style={{ color: "var(--text-muted)" }}>
          Use the sidebar to manage Customers, Products & Stock, and Sales Challans.
        </p>
      </div>
    </div>
  );
}
