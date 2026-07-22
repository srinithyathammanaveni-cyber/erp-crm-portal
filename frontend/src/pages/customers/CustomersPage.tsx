import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listCustomersApi, createCustomerApi } from "../../api/endpoints";
import { apiErrorMessage } from "../../api/client";
import type { Customer } from "../../types";
import { useAuth } from "../../context/AuthContext";

export default function CustomersPage() {
  const { user } = useAuth();
  const canEdit = user?.role === "ADMIN" || user?.role === "SALES";

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    try {
      const res = await listCustomersApi({
        page: String(page),
        limit: "10",
        search: search || undefined,
        status: status || undefined,
      });
      setCustomers(res.data.data);
      setTotalPages(res.data.pagination.totalPages || 1);
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, status]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    load();
  }

  return (
    <div>
      <h2>Customers</h2>

      <form className="toolbar" onSubmit={handleSearchSubmit}>
        <input
          placeholder="Search name, mobile, business..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          <option value="LEAD">Lead</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
        <button type="submit" className="secondary">Search</button>
        <div className="spacer" />
        {canEdit && (
          <button type="button" onClick={() => setShowForm((s) => !s)}>
            {showForm ? "Cancel" : "+ Add Customer"}
          </button>
        )}
      </form>

      {error && <p className="error-text">{error}</p>}

      {showForm && (
        <NewCustomerForm
          onCreated={() => {
            setShowForm(false);
            load();
          }}
        />
      )}

      <div className="card" style={{ padding: 0 }}>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Business</th>
              <th>Mobile</th>
              <th>Type</th>
              <th>Status</th>
              <th>Follow-up</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id}>
                <td><Link to={`/customers/${c.id}`}>{c.name}</Link></td>
                <td>{c.businessName || "-"}</td>
                <td>{c.mobile}</td>
                <td>{c.customerType}</td>
                <td><span className={`badge ${c.status.toLowerCase()}`}>{c.status}</span></td>
                <td>{c.followUpDate ? new Date(c.followUpDate).toLocaleDateString() : "-"}</td>
              </tr>
            ))}
            {customers.length === 0 && (
              <tr><td colSpan={6} style={{ textAlign: "center", color: "var(--text-muted)", padding: 24 }}>No customers found</td></tr>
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

function NewCustomerForm({ onCreated }: { onCreated: () => void }) {
  const [form, setForm] = useState({
    name: "", mobile: "", email: "", businessName: "", gstNumber: "",
    customerType: "RETAIL", address: "", status: "LEAD", followUpDate: "", notes: "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function update(field: string, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await createCustomerApi({
        ...form,
        followUpDate: form.followUpDate ? new Date(form.followUpDate).toISOString() : undefined,
      } as any);
      onCreated();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>New Customer</h3>
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div>
            <label>Name *</label>
            <input required value={form.name} onChange={(e) => update("name", e.target.value)} />
          </div>
          <div>
            <label>Mobile *</label>
            <input required value={form.mobile} onChange={(e) => update("mobile", e.target.value)} />
          </div>
          <div>
            <label>Email</label>
            <input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} />
          </div>
          <div>
            <label>Business Name</label>
            <input value={form.businessName} onChange={(e) => update("businessName", e.target.value)} />
          </div>
          <div>
            <label>GST Number</label>
            <input value={form.gstNumber} onChange={(e) => update("gstNumber", e.target.value)} />
          </div>
          <div>
            <label>Customer Type *</label>
            <select value={form.customerType} onChange={(e) => update("customerType", e.target.value)}>
              <option value="RETAIL">Retail</option>
              <option value="WHOLESALE">Wholesale</option>
              <option value="DISTRIBUTOR">Distributor</option>
            </select>
          </div>
          <div>
            <label>Status</label>
            <select value={form.status} onChange={(e) => update("status", e.target.value)}>
              <option value="LEAD">Lead</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
          <div>
            <label>Follow-up Date</label>
            <input type="date" value={form.followUpDate} onChange={(e) => update("followUpDate", e.target.value)} />
          </div>
          <div className="full">
            <label>Address</label>
            <input value={form.address} onChange={(e) => update("address", e.target.value)} />
          </div>
          <div className="full">
            <label>Notes</label>
            <textarea value={form.notes} onChange={(e) => update("notes", e.target.value)} />
          </div>
        </div>
        {error && <p className="error-text">{error}</p>}
        <div style={{ marginTop: 14 }}>
          <button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Customer"}</button>
        </div>
      </form>
    </div>
  );
}
