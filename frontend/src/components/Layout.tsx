import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <h1>ERP / CRM Portal</h1>
        <nav>
          <NavLink to="/" end className={({ isActive }) => (isActive ? "active" : "")}>Dashboard</NavLink>
          <NavLink to="/customers" className={({ isActive }) => (isActive ? "active" : "")}>Customers</NavLink>
          <NavLink to="/products" className={({ isActive }) => (isActive ? "active" : "")}>Products & Stock</NavLink>
          <NavLink to="/challans" className={({ isActive }) => (isActive ? "active" : "")}>Sales Challans</NavLink>
        </nav>
        <div className="user-info">
          {user?.name}
          <br />
          Role: {user?.role}
          <button className="logout" onClick={logout}>Log out</button>
        </div>
      </aside>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
