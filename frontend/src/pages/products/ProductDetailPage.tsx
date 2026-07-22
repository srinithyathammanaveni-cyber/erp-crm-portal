import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getProductApi, recordStockMovementApi } from "../../api/endpoints";
import { apiErrorMessage } from "../../api/client";
import type { Product } from "../../types";
import { useAuth } from "../../context/AuthContext";

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const canEdit = user?.role === "ADMIN" || user?.role === "WAREHOUSE";

  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState("");
  const [movementType, setMovementType] = useState<"IN" | "OUT">("IN");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    if (!id) return;
    try {
      const res = await getProductApi(id);
      setProduct(res.data.data);
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  }

  useEffect(() => { load(); }, [id]);

  async function handleMovement(e: React.FormEvent) {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    setError("");
    try {
      await recordStockMovementApi(id, {
        quantity: parseInt(quantity, 10),
        movementType,
        reason,
      });
      setQuantity("");
      setReason("");
      load();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (!product) return error ? <p className="error-text">{error}</p> : <p>Loading...</p>;

  const low = product.currentStock <= product.minStockAlert;

  return (
    <div>
      <Link to="/products">&larr; Back to Products</Link>
      <h2>{product.name}</h2>

      <div className="card">
        <div className="form-grid">
          <div><label>SKU</label>{product.sku}</div>
          <div><label>Category</label>{product.category || "-"}</div>
          <div><label>Unit Price</label>₹{product.unitPrice}</div>
          <div><label>Current Stock</label>
            <span style={{ color: low ? "var(--danger)" : undefined, fontWeight: 600 }}>
              {product.currentStock} {low && "⚠ Below minimum"}
            </span>
          </div>
          <div><label>Min Stock Alert</label>{product.minStockAlert}</div>
          <div><label>Location</label>{product.location || "-"}</div>
        </div>
      </div>

      {canEdit && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Record Stock Movement</h3>
          <form onSubmit={handleMovement} className="form-grid">
            <div>
              <label>Type</label>
              <select value={movementType} onChange={(e) => setMovementType(e.target.value as "IN" | "OUT")}>
                <option value="IN">IN (add stock)</option>
                <option value="OUT">OUT (remove stock)</option>
              </select>
            </div>
            <div>
              <label>Quantity *</label>
              <input required type="number" min={1} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
            </div>
            <div className="full">
              <label>Reason *</label>
              <input required placeholder="e.g. New purchase order received, Damaged goods, Stock correction" value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
            {error && <p className="error-text full">{error}</p>}
            <div className="full">
              <button type="submit" disabled={saving}>{saving ? "Saving..." : "Record Movement"}</button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Stock Movement Log</h3>
        <table>
          <thead><tr><th>Date</th><th>Type</th><th>Qty</th><th>Reason</th><th>By</th></tr></thead>
          <tbody>
            {(product.stockMovements || []).map((m) => (
              <tr key={m.id}>
                <td>{new Date(m.createdAt).toLocaleString()}</td>
                <td><span className={`badge ${m.movementType === "IN" ? "active" : "inactive"}`}>{m.movementType}</span></td>
                <td>{m.quantity}</td>
                <td>{m.reason}</td>
                <td>{m.createdBy?.name || "-"}</td>
              </tr>
            ))}
            {(!product.stockMovements || product.stockMovements.length === 0) && (
              <tr><td colSpan={5} style={{ textAlign: "center", color: "var(--text-muted)", padding: 24 }}>No movements yet</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
