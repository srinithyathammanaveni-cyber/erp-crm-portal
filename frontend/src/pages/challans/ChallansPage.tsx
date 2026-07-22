import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listChallansApi } from "../../api/endpoints";
import { apiErrorMessage } from "../../api/client";
import type { Challan } from "../../types";
import { useAuth } from "../../context/AuthContext";

export default function ChallansPage() {
  const { user } = useAuth();
  const canCreate = user?.role === "ADMIN" || user?.role === "SALES";

  const [challans, setChallans] = useState<Challan[]>([]);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState("");

  async function load() {
    try {
      const res = await listChallansApi({ page: String(page), limit: "10", status: status || undefined });
      setChallans(res.data.data);
      setTotalPages(res.data.pagination.totalPages || 1);
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  }

  useEffect(() => { load(); }, [page, status]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <h2>Sales Challans</h2>

      <div className="toolbar">
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
        <div className="spacer" />
        {canCreate && <Link to="/challans/new" className="btn"><button type="button">+ New Challan</button></Link>}
      </div>

      {error && <p className="error-text">{error}</p>}

      <div className="card" style={{ padding: 0 }}>
        <table>
          <thead><tr><th>Challan #</th><th>Customer</th><th>Items</th><th>Total Qty</th><th>Status</th><th>Date</th></tr></thead>
          <tbody>
            {challans.map((ch) => (
              <tr key={ch.id}>
                <td><Link to={`/challans/${ch.id}`}>{ch.challanNumber}</Link></td>
                <td>{ch.customer?.businessName || ch.customer?.name || "-"}</td>
                <td>{ch.items?.length ?? 0}</td>
                <td>{ch.totalQuantity}</td>
                <td><span className={`badge ${ch.status.toLowerCase()}`}>{ch.status}</span></td>
                <td>{new Date(ch.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
            {challans.length === 0 && (
              <tr><td colSpan={6} style={{ textAlign: "center", color: "var(--text-muted)", padding: 24 }}>No challans found</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="pagination">
        <button className="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</button>
        <span>Page {page} of {totalPages}</span>
        <button className="secondary" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
      </div>
    </div>
  );
}
