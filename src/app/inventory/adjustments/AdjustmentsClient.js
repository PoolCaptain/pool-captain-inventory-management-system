"use client";

import { useMemo, useState } from "react";

import {
  FaPlus,
  FaTrash,
  FaWarehouse,
  FaCalendarAlt,
  FaSearch,
  FaCheckCircle,
  FaHistory,
  FaArrowUp,
  FaArrowDown,
  FaClipboardCheck,
} from "react-icons/fa";

import "./adjustments.css";

const emptyItem = {
  product: "",
  actualQuantity: "",
};

const adjustmentReasons = [
  "Physical Stock Count",
  "Damaged Products",
  "Missing / Lost Stock",
  "Opening Stock Correction",
  "Data Correction",
  "Other",
];

export default function AdjustmentsClient({ initialData }) {
  const [products, setProducts] = useState(initialData.products || []);
  const [warehouses, setWarehouses] = useState(
    initialData.warehouses || []
  );
  const [balances, setBalances] = useState(initialData.balances || []);
  const [transactions, setTransactions] = useState(
    initialData.transactions || []
  );

  const [form, setForm] = useState({
    warehouse:
      initialData.warehouses?.find((warehouse) => warehouse.isDefault)?._id ||
      initialData.warehouses?.[0]?._id ||
      "",
    transactionDate:
      initialData.today || new Date().toISOString().slice(0, 10),
    purpose: "Physical Stock Count",
    remarks: "",
  });

  const [items, setItems] = useState([{ ...emptyItem }]);

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadData() {
    try {
      setLoading(true);

      const response = await fetch("/api/inventory/adjustments");
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load adjustment data.");
      }

      setProducts(data.products || []);
      setWarehouses(data.warehouses || []);
      setBalances(data.balances || []);
      setTransactions(data.transactions || []);

      const defaultWarehouse = data.warehouses?.find(
        (warehouse) => warehouse.isDefault
      );

      setForm((previous) => ({
        ...previous,
        warehouse:
          previous.warehouse ||
          defaultWarehouse?._id ||
          data.warehouses?.[0]?._id ||
          "",
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function updateForm(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function updateItem(index, name, value) {
    setItems((previous) =>
      previous.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, [name]: value }
          : item
      )
    );
  }

  function addItem() {
    setItems((previous) => [
      ...previous,
      { ...emptyItem },
    ]);
  }

  function removeItem(index) {
    if (items.length === 1) return;

    setItems((previous) =>
      previous.filter((_, itemIndex) => itemIndex !== index)
    );
  }

  function getSystemQuantity(productId) {
    const balance = balances.find(
      (item) =>
        item.product?._id === productId &&
        item.warehouse?._id === form.warehouse
    );

    return Number(balance?.quantity || 0);
  }

  function getDifference(item) {
    if (
      !item.product ||
      item.actualQuantity === "" ||
      item.actualQuantity === null
    ) {
      return null;
    }

    return (
      Number(item.actualQuantity) -
      getSystemQuantity(item.product)
    );
  }

  const adjustmentSummary = useMemo(() => {
    let increases = 0;
    let decreases = 0;
    let changes = 0;

    items.forEach((item) => {
      if (!item.product || item.actualQuantity === "") return;

      const balance = balances.find(
        (entry) =>
          entry.product?._id === item.product &&
          entry.warehouse?._id === form.warehouse
      );

      const systemQuantity = Number(balance?.quantity || 0);

      const difference =
        Number(item.actualQuantity) - systemQuantity;

      if (difference > 0) {
        increases += difference;
        changes++;
      }

      if (difference < 0) {
        decreases += Math.abs(difference);
        changes++;
      }
    });

    return {
      increases,
      decreases,
      changes,
    };
  }, [items, balances, form.warehouse]);

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (!form.warehouse) {
      setError("Please select a warehouse.");
      return;
    }

    if (!form.transactionDate) {
      setError("Please select an adjustment date.");
      return;
    }

    if (!form.purpose) {
      setError("Please select an adjustment reason.");
      return;
    }

    const invalidItem = items.some(
      (item) =>
        !item.product ||
        item.actualQuantity === "" ||
        !Number.isFinite(Number(item.actualQuantity)) ||
        Number(item.actualQuantity) < 0
    );

    if (invalidItem) {
      setError(
        "Please select products and enter valid physical stock quantities."
      );
      return;
    }

    const selectedProducts = items.map((item) => item.product);

    if (new Set(selectedProducts).size !== selectedProducts.length) {
      setError("Please select each product only once.");
      return;
    }

    if (adjustmentSummary.changes === 0) {
      setError("No stock differences found. Nothing to adjust.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to post this stock adjustment? Warehouse quantities will be updated."
    );

    if (!confirmed) return;

    setSaving(true);

    try {
      const response = await fetch("/api/inventory/adjustments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          items: items.map((item) => ({
            product: item.product,
            actualQuantity: Number(item.actualQuantity),
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Adjustment failed.");
      }

      setMessage(
        `Successfully posted adjustment ${data.transaction.transactionNumber}. Warehouse stock has been updated.`
      );

      setItems([{ ...emptyItem }]);

      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const filteredTransactions = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return transactions;

    return transactions.filter((transaction) => {
      const values = [
        transaction.transactionNumber,
        transaction.purpose,
        transaction.remarks,
        transaction.warehouse?.name,
        ...((transaction.items || []).map(
          (item) =>
            `${item.product?.name || ""} ${item.product?.sku || ""} ${item.remarks || ""}`
        )),
      ];

      return values.some((value) =>
        String(value || "").toLowerCase().includes(keyword)
      );
    });
  }, [transactions, search]);

  function formatDate(value) {
    if (!value) return "—";

    return new Date(value).toLocaleDateString("en-PK", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  if (loading) {
    return (
      <div className="adjustments-loading">
        Loading Stock Adjustment module...
      </div>
    );
  }

  return (
    <div className="adjustments-page">
      <div className="adjustments-heading">
        <div>
          <div className="adjustments-breadcrumb">
            Inventory <span>/</span> Stock Management <span>/</span> Adjustments
          </div>

          <h1>Stock Adjustments</h1>

          <p>
            Correct warehouse inventory after physical stock verification.
          </p>
        </div>

        <div className="adjustments-heading-icon">
          <FaClipboardCheck />
        </div>
      </div>

      {message && (
        <div className="adjustments-success">
          <FaCheckCircle />
          {message}
        </div>
      )}

      {error && (
        <div className="adjustments-error">
          {error}
        </div>
      )}

      {warehouses.length === 0 && (
        <div className="adjustments-warning">
          No active warehouses found. Please create a warehouse first.
        </div>
      )}

      {products.length === 0 && (
        <div className="adjustments-warning">
          No active products found. Please add products first.
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="adjustments-card">
          <div className="adjustments-card-heading">
            <div>
              <h2>Adjustment Information</h2>
              <p>Select the warehouse and enter adjustment details.</p>
            </div>
          </div>

          <div className="adjustments-form-grid">
            <div className="adjustments-field">
              <label>
                <FaWarehouse /> Warehouse <span>*</span>
              </label>

              <select
                value={form.warehouse}
                onChange={(e) => updateForm("warehouse", e.target.value)}
                required
              >
                <option value="">Select Warehouse</option>

                {warehouses.map((warehouse) => (
                  <option key={warehouse._id} value={warehouse._id}>
                    {warehouse.name} ({warehouse.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="adjustments-field">
              <label>
                <FaCalendarAlt /> Adjustment Date <span>*</span>
              </label>

              <input
                type="date"
                value={form.transactionDate}
                onChange={(e) =>
                  updateForm("transactionDate", e.target.value)
                }
                required
              />
            </div>

            <div className="adjustments-field">
              <label>
                Adjustment Reason <span>*</span>
              </label>

              <select
                value={form.purpose}
                onChange={(e) => updateForm("purpose", e.target.value)}
                required
              >
                {adjustmentReasons.map((reason) => (
                  <option key={reason} value={reason}>
                    {reason}
                  </option>
                ))}
              </select>
            </div>

            <div className="adjustments-field">
              <label>Additional Remarks</label>

              <input
                type="text"
                placeholder="Enter adjustment details..."
                value={form.remarks}
                onChange={(e) => updateForm("remarks", e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="adjustments-card">
          <div className="adjustments-card-heading adjustments-products-heading">
            <div>
              <h2>Physical Stock Verification</h2>
              <p>
                Compare system quantities with actual physical quantities.
              </p>
            </div>

            <button
              type="button"
              className="adjustments-add-line"
              onClick={addItem}
            >
              <FaPlus /> Add Product
            </button>
          </div>

          <div className="adjustments-table-wrapper">
            <table className="adjustments-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>System Stock</th>
                  <th>Physical Stock</th>
                  <th>Difference</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {items.map((item, index) => {
                  const selectedProduct = products.find(
                    (product) => product._id === item.product
                  );

                  const systemQuantity = item.product
                    ? getSystemQuantity(item.product)
                    : 0;

                  const difference = getDifference(item);

                  return (
                    <tr key={index}>
                      <td>
                        <select
                          value={item.product}
                          onChange={(e) =>
                            updateItem(index, "product", e.target.value)
                          }
                          required
                        >
                          <option value="">Select Product</option>

                          {products.map((product) => (
                            <option
                              key={product._id}
                              value={product._id}
                            >
                              {product.name}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td>
                        <span className="adjustments-sku">
                          {selectedProduct?.sku || "—"}
                        </span>
                      </td>

                      <td>
                        <strong className="adjustments-system-stock">
                          {item.product ? systemQuantity : "—"}
                        </strong>
                      </td>

                      <td>
                        <input
                          type="number"
                          min="0"
                          step="0.001"
                          placeholder="Physical quantity"
                          value={item.actualQuantity}
                          onChange={(e) =>
                            updateItem(
                              index,
                              "actualQuantity",
                              e.target.value
                            )
                          }
                          required
                        />
                      </td>

                      <td>
                        {difference === null ? (
                          <span className="adjustments-no-difference">
                            —
                          </span>
                        ) : difference > 0 ? (
                          <span className="adjustments-increase">
                            <FaArrowUp /> +{difference}
                          </span>
                        ) : difference < 0 ? (
                          <span className="adjustments-decrease">
                            <FaArrowDown /> {difference}
                          </span>
                        ) : (
                          <span className="adjustments-no-difference">
                            No Change
                          </span>
                        )}
                      </td>

                      <td>
                        <button
                          type="button"
                          className="adjustments-remove-line"
                          onClick={() => removeItem(index)}
                          disabled={items.length === 1}
                          title="Remove product"
                        >
                          <FaTrash />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="adjustments-information-note">
            Physical Stock means the actual quantity counted in the selected
            warehouse. The system will calculate the difference automatically.
          </div>
        </div>

        <div className="adjustments-bottom-grid">
          <div className="adjustments-card adjustments-note-card">
            <div className="adjustments-card-heading">
              <div>
                <h2>Important Information</h2>
                <p>Please verify quantities before posting.</p>
              </div>
            </div>

            <div className="adjustments-note-content">
              <p>
                <span className="adjustments-increase-dot"></span>
                <strong>Increase:</strong> Physical stock is greater than
                system stock.
              </p>

              <p>
                <span className="adjustments-decrease-dot"></span>
                <strong>Decrease:</strong> Physical stock is less than
                system stock.
              </p>

              <p>
                <span className="adjustments-neutral-dot"></span>
                <strong>No Change:</strong> Both quantities are equal.
              </p>
            </div>
          </div>

          <div className="adjustments-summary">
            <h2>Adjustment Summary</h2>

            <div className="adjustments-summary-row">
              <span>Product Lines</span>
              <strong>{items.length}</strong>
            </div>

            <div className="adjustments-summary-row">
              <span>Products with Changes</span>
              <strong>{adjustmentSummary.changes}</strong>
            </div>

            <div className="adjustments-summary-row adjustments-positive-row">
              <span>Total Increase</span>
              <strong>+{adjustmentSummary.increases}</strong>
            </div>

            <div className="adjustments-summary-row adjustments-negative-row">
              <span>Total Decrease</span>
              <strong>-{adjustmentSummary.decreases}</strong>
            </div>

            <button
              type="submit"
              className="adjustments-submit"
              disabled={
                saving ||
                !products.length ||
                !warehouses.length
              }
            >
              {saving ? "Posting Adjustment..." : "Post Adjustment"}
            </button>

            <p className="adjustments-submit-note">
              Posting will immediately update the selected warehouse stock.
            </p>
          </div>
        </div>
      </form>

      <div className="adjustments-card adjustments-history-card">
        <div className="adjustments-card-heading adjustments-history-heading">
          <div>
            <h2>
              <FaHistory /> Adjustment History
            </h2>
            <p>Previously posted stock adjustments.</p>
          </div>

          <div className="adjustments-search">
            <FaSearch />

            <input
              type="text"
              placeholder="Search adjustments..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="adjustments-history-wrapper">
          <table className="adjustments-history-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Adjustment No.</th>
                <th>Warehouse</th>
                <th>Reason</th>
                <th>Products</th>
                <th>Adjustment Details</th>
              </tr>
            </thead>

            <tbody>
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan="6" className="adjustments-empty">
                    No adjustment records found.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((transaction) => (
                  <tr key={transaction._id}>
                    <td>{formatDate(transaction.transactionDate)}</td>

                    <td>
                      <strong className="adjustments-transaction-number">
                        {transaction.transactionNumber}
                      </strong>
                    </td>

                    <td>
                      {transaction.warehouse?.name || "—"}
                    </td>

                    <td>{transaction.purpose || "—"}</td>

                    <td>
                      {transaction.items?.length || 0} products
                    </td>

                    <td>
                      <div className="adjustments-history-details">
                        {transaction.items?.map((item, index) => (
                          <div key={item._id || index}>
                            <strong>
                              {item.product?.name || "Product"}
                            </strong>

                            <span>
                              {item.remarks || `Quantity: ${item.quantity}`}
                            </span>
                          </div>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}