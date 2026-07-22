import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getCustomerApi, addFollowUpNoteApi, updateCustomerApi } from "../../api/endpoints";
import { apiErrorMessage } from "../../api/client";
import type { Customer } from "../../types";
import { useAuth } from "../../context/AuthContext";

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const canEdit = user?.role === "ADMIN" || user?.role === "SALES";

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  async function load() {
    if (!id) return;
    try {
      const res = await getCustomerApi(id);
      setCustomer(res.data.data);
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  }

  useEffect(() => { load(); }, [id]);

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !note.trim()) return;
    setSavingNote(true);
    try {
      await addFollowUpNoteApi(id, note.trim());
      setNote("");
      load();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSavingNote(false);
    }
  }

  async function handleStatusChange(newStatus: string) {
    if (!id) return;
    try {
      await updateCustomerApi(id, { status: newStatus as any });
      load();
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  }

  if (error) return <p className="error-text">{error}</p>;
  if (!customer) return <p>Loading...</p>;

  return (
    <div>
      <Link to="/customers">&larr; Back to Customers</Link>
      <h2>{customer.name}</h2>

      <div className="card">
        <div className="form-grid">
          <div><label>Business</label>{customer.businessName || "-"}</div>
          <div><label>Mobile</label>{customer.mobile}</div>
          <div><label>Email</label>{customer.email || "-"}</div>
          <div><label>GST Number</label>{customer.gstNumber || "-"}</div>
          <div><label>Type</label>{customer.customerType}</div>
          <div>
            <label>Status</label>
            {canEdit ? (
              <select value={customer.status} onChange={(e) => handleStatusChange(e.target.value)}>
                <option value="LEAD">Lead</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            ) : (
              <span className={`badge ${customer.status.toLowerCase()}`}>{customer.status}</span>
            )}
          </div>
          <div className="full"><label>Address</label>{customer.address || "-"}</div>
          <div className="full"><label>Notes</label>{customer.notes || "-"}</div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Follow-up Notes</h3>
        {canEdit && (
          <form onSubmit={handleAddNote} style={{ display: "flex", gap: 8, marginBottom: 16 }}>
            <input
              placeholder="Add a follow-up note..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              style={{ flex: 1 }}
            />
            <button type="submit" disabled={savingNote}>Add</button>
          </form>
        )}
        {customer.followUpNotes && customer.followUpNotes.length > 0 ? (
          <ul style={{ listStyle: "none", padding: 0 }}>
            {customer.followUpNotes.map((n) => (
              <li key={n.id} style={{ borderBottom: "1px solid var(--border)", padding: "10px 0" }}>
                <div>{n.note}</div>
                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                  {n.createdBy?.name} &middot; {new Date(n.createdAt).toLocaleString()}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p style={{ color: "var(--text-muted)" }}>No follow-up notes yet.</p>
        )}
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Recent Challans</h3>
        {customer.challans && customer.challans.length > 0 ? (
          <table>
            <thead><tr><th>Challan #</th><th>Status</th><th>Qty</th><th>Date</th></tr></thead>
            <tbody>
              {customer.challans.map((ch) => (
                <tr key={ch.id}>
                  <td><Link to={`/challans/${ch.id}`}>{ch.challanNumber}</Link></td>
                  <td><span className={`badge ${ch.status.toLowerCase()}`}>{ch.status}</span></td>
                  <td>{ch.totalQuantity}</td>
                  <td>{new Date(ch.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p style={{ color: "var(--text-muted)" }}>No challans yet.</p>
        )}
      </div>
    </div>
  );
}
