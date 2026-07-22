import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getChallanApi, confirmChallanApi, cancelChallanApi } from "../../api/endpoints";
import { apiErrorMessage } from "../../api/client";
import type { Challan } from "../../types";
import { useAuth } from "../../context/AuthContext";

export default function ChallanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const canAct = user?.role === "ADMIN" || user?.role === "SALES";

  const [challan, setChallan] = useState<Challan | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    if (!id) return;
    try {
      const res = await getChallanApi(id);
      setChallan(res.data.data);
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  }

  useEffect(() => { load(); }, [id]);

  async function handleConfirm() {
    if (!id) return;
    setBusy(true);
    setError("");
    try {
      await confirmChallanApi(id);
      load();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleCancel() {
    if (!id) return;
    if (!confirm("Cancel this challan? If confirmed, stock will be restored.")) return;
    setBusy(true);
    setError("");
    try {
      await cancelChallanApi(id);
      load();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (!challan) return error ? <p className="error-text">{error}</p> : <p>Loading...</p>;

  return (
    <div>
      <Link to="/challans">&larr; Back to Challans</Link>
      <h2>{challan.challanNumber} <span className={`badge ${challan.status.toLowerCase()}`}>{challan.status}</span></h2>

      <div className="card">
        <div className="form-grid">
          <div><label>Customer</label>{challan.customer?.name} {challan.customer?.businessName ? `(${challan.customer.businessName})` : ""}</div>
          <div><label>Total Quantity</label>{challan.totalQuantity}</div>
          <div><label>Created</label>{new Date(challan.createdAt).toLocaleString()}</div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Items</h3>
        <table>
          <thead><tr><th>Product</th><th>SKU</th><th>Unit Price (at time of sale)</th><th>Qty</th><th>Subtotal</th></tr></thead>
          <tbody>
            {challan.items.map((it) => (
              <tr key={it.id}>
                <td>{it.productName}</td>
                <td>{it.productSku}</td>
                <td>₹{it.unitPrice}</td>
                <td>{it.quantity}</td>
                <td>₹{(parseFloat(it.unitPrice) * it.quantity).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {error && <p className="error-text">{error}</p>}

      {canAct && challan.status === "DRAFT" && (
        <div style={{ display: "flex", gap: 10 }}>
          <button disabled={busy} onClick={handleConfirm}>
            {busy ? "Processing..." : "Confirm Challan (deduct stock)"}
          </button>
          <button className="danger" disabled={busy} onClick={handleCancel}>Cancel Challan</button>
        </div>
      )}
      {canAct && challan.status === "CONFIRMED" && (
        <button className="danger" disabled={busy} onClick={handleCancel}>
          {busy ? "Processing..." : "Cancel Challan (restore stock)"}
        </button>
      )}
    </div>
  );
}
