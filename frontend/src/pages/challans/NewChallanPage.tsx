import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { listCustomersApi, listProductsApi, createChallanApi } from "../../api/endpoints";
import { apiErrorMessage } from "../../api/client";
import type { Customer, Product } from "../../types";

interface LineItem { productId: string; quantity: string }

export default function NewChallanPage() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [items, setItems] = useState<LineItem[]>([{ productId: "", quantity: "1" }]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    listCustomersApi({ limit: "100" }).then((res) => setCustomers(res.data.data));
    listProductsApi({ limit: "100" }).then((res) => setProducts(res.data.data));
  }, []);

  function updateItem(index: number, field: keyof LineItem, value: string) {
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, [field]: value } : it)));
  }

  function addRow() {
    setItems((prev) => [...prev, { productId: "", quantity: "1" }]);
  }

  function removeRow(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  function productStock(productId: string) {
    return products.find((p) => p.id === productId)?.currentStock;
  }

  async function handleSave(status: "DRAFT" | "CONFIRMED") {
    setError("");
    if (!customerId) {
      setError("Please select a customer");
      return;
    }
    const validItems = items
      .filter((it) => it.productId && parseInt(it.quantity, 10) > 0)
      .map((it) => ({ productId: it.productId, quantity: parseInt(it.quantity, 10) }));

    if (validItems.length === 0) {
      setError("Add at least one product with a quantity");
      return;
    }

    setSaving(true);
    try {
      const res = await createChallanApi({ customerId, items: validItems, status });
      navigate(`/challans/${res.data.data.id}`);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <h2>New Sales Challan</h2>

      <div className="card">
        <label>Customer *</label>
        <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
          <option value="">Select a customer...</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}{c.businessName ? ` (${c.businessName})` : ""}
            </option>
          ))}
        </select>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Products</h3>
        {items.map((item, index) => {
          const stock = productStock(item.productId);
          return (
            <div key={index} style={{ display: "flex", gap: 10, marginBottom: 10, alignItems: "center" }}>
              <select
                style={{ flex: 2 }}
                value={item.productId}
                onChange={(e) => updateItem(index, "productId", e.target.value)}
              >
                <option value="">Select product...</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} (SKU: {p.sku}) — stock: {p.currentStock}</option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                style={{ width: 100 }}
                value={item.quantity}
                onChange={(e) => updateItem(index, "quantity", e.target.value)}
              />
              {stock !== undefined && parseInt(item.quantity || "0", 10) > stock && (
                <span style={{ color: "var(--danger)", fontSize: 12 }}>Exceeds stock ({stock})</span>
              )}
              <button type="button" className="secondary" onClick={() => removeRow(index)} disabled={items.length === 1}>
                Remove
              </button>
            </div>
          );
        })}
        <button type="button" className="secondary" onClick={addRow}>+ Add Product</button>
      </div>

      {error && <p className="error-text">{error}</p>}

      <div style={{ display: "flex", gap: 10 }}>
        <button className="secondary" disabled={saving} onClick={() => handleSave("DRAFT")}>
          {saving ? "Saving..." : "Save as Draft"}
        </button>
        <button disabled={saving} onClick={() => handleSave("CONFIRMED")}>
          {saving ? "Saving..." : "Save & Confirm (deducts stock)"}
        </button>
      </div>
    </div>
  );
}
