import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listProductsApi, createProductApi } from "../../api/endpoints";
import { apiErrorMessage } from "../../api/client";
import type { Product } from "../../types";
import { useAuth } from "../../context/AuthContext";

export default function ProductsPage() {
  const { user } = useAuth();
  const canEdit = user?.role === "ADMIN" || user?.role === "WAREHOUSE";

  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    try {
      const res = await listProductsApi({
        page: String(page),
        limit: "10",
        search: search || undefined,
        lowStockOnly: lowStockOnly ? "true" : undefined,
      });
      setProducts(res.data.data);
      setTotalPages(res.data.pagination.totalPages || 1);
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  }

  useEffect(() => { load(); }, [page, lowStockOnly]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <h2>Products & Inventory</h2>

      <form className="toolbar" onSubmit={(e) => { e.preventDefault(); setPage(1); load(); }}>
        <input placeholder="Search name or SKU..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 14 }}>
          <input
            type="checkbox"
            style={{ width: "auto" }}
            checked={lowStockOnly}
            onChange={(e) => { setLowStockOnly(e.target.checked); setPage(1); }}
          />
          Low stock only
        </label>
        <button type="submit" className="secondary">Search</button>
        <div className="spacer" />
        {canEdit && (
          <button type="button" onClick={() => setShowForm((s) => !s)}>
            {showForm ? "Cancel" : "+ Add Product"}
          </button>
        )}
      </form>

      {error && <p className="error-text">{error}</p>}
      {showForm && <NewProductForm onCreated={() => { setShowForm(false); load(); }} />}

      <div className="card" style={{ padding: 0 }}>
        <table>
          <thead>
            <tr><th>Name</th><th>SKU</th><th>Category</th><th>Price</th><th>Stock</th><th>Location</th></tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const low = p.currentStock <= p.minStockAlert;
              return (
                <tr key={p.id}>
                  <td><Link to={`/products/${p.id}`}>{p.name}</Link></td>
                  <td>{p.sku}</td>
                  <td>{p.category || "-"}</td>
                  <td>₹{p.unitPrice}</td>
                  <td style={{ color: low ? "var(--danger)" : undefined, fontWeight: low ? 600 : undefined }}>
                    {p.currentStock} {low && "⚠"}
                  </td>
                  <td>{p.location || "-"}</td>
                </tr>
              );
            })}
            {products.length === 0 && (
              <tr><td colSpan={6} style={{ textAlign: "center", color: "var(--text-muted)", padding: 24 }}>No products found</td></tr>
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

function NewProductForm({ onCreated }: { onCreated: () => void }) {
  const [form, setForm] = useState({
    name: "", sku: "", category: "", unitPrice: "", currentStock: "0", minStockAlert: "0", location: "",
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
      await createProductApi({
        name: form.name,
        sku: form.sku,
        category: form.category || undefined,
        unitPrice: parseFloat(form.unitPrice || "0"),
        currentStock: parseInt(form.currentStock || "0", 10),
        minStockAlert: parseInt(form.minStockAlert || "0", 10),
        location: form.location || undefined,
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
      <h3 style={{ marginTop: 0 }}>New Product</h3>
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div><label>Name *</label><input required value={form.name} onChange={(e) => update("name", e.target.value)} /></div>
          <div><label>SKU *</label><input required value={form.sku} onChange={(e) => update("sku", e.target.value)} /></div>
          <div><label>Category</label><input value={form.category} onChange={(e) => update("category", e.target.value)} /></div>
          <div><label>Unit Price *</label><input required type="number" step="0.01" value={form.unitPrice} onChange={(e) => update("unitPrice", e.target.value)} /></div>
          <div><label>Opening Stock</label><input type="number" value={form.currentStock} onChange={(e) => update("currentStock", e.target.value)} /></div>
          <div><label>Min Stock Alert</label><input type="number" value={form.minStockAlert} onChange={(e) => update("minStockAlert", e.target.value)} /></div>
          <div className="full"><label>Location / Warehouse</label><input value={form.location} onChange={(e) => update("location", e.target.value)} /></div>
        </div>
        {error && <p className="error-text">{error}</p>}
        <div style={{ marginTop: 14 }}>
          <button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Product"}</button>
        </div>
      </form>
    </div>
  );
}
