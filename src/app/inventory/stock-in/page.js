"use client";

import { useEffect, useMemo, useState } from "react";

import {
  FaPlus,
  FaTrash,
  FaBox,
  FaWarehouse,
  FaTruck,
  FaCalendarAlt,
  FaFileInvoice,
  FaCheckCircle,
  FaExclamationTriangle,
  FaUndo,
} from "react-icons/fa";

import "./stock-in.css";

const emptyItem = {
  category: "",
  subcategory: "",
  product: "",
  quantity: 1,
  unitPrice: 0,
  remarks: "",
};

const initialForm = {
  vendor: "",
  warehouse: "",
  transactionDate: new Date().toISOString().slice(0, 10),
  referenceNumber: "",
  paymentStatus: "unpaid",
  purpose: "Purchase",
  remarks: "",
};

function getId(value) {
  if (!value) return "";

  if (typeof value === "object") {
    return value._id || value.id || "";
  }

  return value;
}

function getTransactionFromResponse(data, transactionId) {
  if (!data) return null;

  const possibleLists = [
    data.transactions,
    data.history,
    data.stockHistory,
    data.data,
    data.results,
  ];

  for (const list of possibleLists) {
    if (Array.isArray(list)) {
      const found = list.find(
        (transaction) =>
          String(transaction._id) === String(transactionId)
      );

      if (found) return found;
    }
  }

  if (data.transaction) {
    if (
      String(data.transaction._id) === String(transactionId)
    ) {
      return data.transaction;
    }
  }

  if (
    data.data &&
    !Array.isArray(data.data) &&
    String(data.data._id) === String(transactionId)
  ) {
    return data.data;
  }

  return null;
}

export default function StockInPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [warehouses, setWarehouses] = useState([]);

  const [form, setForm] = useState(initialForm);
  const [items, setItems] = useState([{ ...emptyItem }]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadingCorrection, setLoadingCorrection] = useState(false);

  const [correctionOf, setCorrectionOf] = useState("");
  const [originalTransaction, setOriginalTransaction] = useState(null);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Main categories only.
  const mainCategories = useMemo(
    () =>
      categories.filter(
        (category) => !getId(category.parentCategory)
      ),
    [categories]
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const correctionId = params.get("correctionOf");

    if (correctionId) {
      setCorrectionOf(correctionId);
    }

    loadData(correctionId);
  }, []);

  async function loadData(correctionId = "") {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/inventory/stock-in");
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load data.");
      }

      const loadedProducts = data.products || [];
      const loadedCategories = data.categories || [];
      const loadedVendors = data.vendors || [];
      const loadedWarehouses = data.warehouses || [];

      setProducts(loadedProducts);
      setCategories(loadedCategories);
      setVendors(loadedVendors);
      setWarehouses(loadedWarehouses);

      const defaultWarehouse = loadedWarehouses.find(
        (warehouse) => warehouse.isDefault
      );

      setForm((previous) => ({
        ...previous,
        warehouse:
          defaultWarehouse?._id ||
          loadedWarehouses[0]?._id ||
          "",
      }));

      if (correctionId) {
        await loadOriginalTransaction(
          correctionId,
          loadedProducts,
          loadedCategories,
          loadedVendors,
          loadedWarehouses
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadOriginalTransaction(
    transactionId,
    loadedProducts,
    loadedCategories,
    loadedVendors,
    loadedWarehouses
  ) {
    try {
      setLoadingCorrection(true);
      setError("");

      const response = await fetch("/api/inventory/stock-history");
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load the original transaction."
        );
      }

      const original = getTransactionFromResponse(
        data,
        transactionId
      );

      if (!original) {
        throw new Error(
          "Original transaction was not found in stock history. Please open Stock History and try again."
        );
      }

      if (original.type !== "STOCK_IN") {
        throw new Error(
          "Only a reversed Stock IN transaction can be corrected here."
        );
      }

      if (original.status !== "REVERSED") {
        throw new Error(
          "This transaction is not reversed. Only reversed transactions can be corrected."
        );
      }

      if (original.correctedByTransaction) {
        throw new Error(
          "This transaction has already been corrected. A second correction is not allowed."
        );
      }

      setOriginalTransaction(original);

      const originalVendorId = getId(original.vendor);
      const originalWarehouseId = getId(original.warehouse);

      const vendorExists = loadedVendors.some(
        (vendor) => String(vendor._id) === String(originalVendorId)
      );

      const warehouseExists = loadedWarehouses.some(
        (warehouse) =>
          String(warehouse._id) === String(originalWarehouseId)
      );

      const originalDate = original.transactionDate
        ? new Date(original.transactionDate)
            .toISOString()
            .slice(0, 10)
        : new Date().toISOString().slice(0, 10);

      setForm({
        vendor: vendorExists ? originalVendorId : "",
        warehouse: warehouseExists ? originalWarehouseId : "",
        transactionDate: originalDate,
        referenceNumber: original.referenceNumber || "",
        paymentStatus: original.paymentStatus || "unpaid",
        purpose: original.purpose || "Purchase",
        remarks: original.remarks || "",
      });

      const originalItems = (original.items || []).map((item) => {
        const productId = getId(item.product);

        const matchingProduct = loadedProducts.find(
          (product) => String(product._id) === String(productId)
        );

        if (!matchingProduct) {
          return {
            ...emptyItem,
            quantity: Number(item.quantity) || 1,
            unitPrice: Number(item.unitPrice) || 0,
            remarks: item.remarks || "",
          };
        }

        const productCategoryId = getId(
          matchingProduct.category
        );

        const productCategory = loadedCategories.find(
          (category) =>
            String(category._id) === String(productCategoryId)
        );

        const parentCategoryId = getId(
          productCategory?.parentCategory
        );

        const selectedMainCategory = parentCategoryId
          ? parentCategoryId
          : productCategoryId;

        const selectedSubcategory = parentCategoryId
          ? productCategoryId
          : "";

        return {
          category: selectedMainCategory,
          subcategory: selectedSubcategory,
          product: productId,
          quantity: Number(item.quantity) || 1,
          unitPrice: Number(item.unitPrice) || 0,
          remarks: item.remarks || "",
        };
      });

      setItems(
        originalItems.length
          ? originalItems
          : [{ ...emptyItem }]
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingCorrection(false);
    }
  }

  function updateForm(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function getSubcategories(categoryId) {
    if (!categoryId) return [];

    return categories.filter(
      (category) =>
        String(getId(category.parentCategory)) ===
        String(categoryId)
    );
  }

  function getProductsForItem(item) {
    if (!item.category) return [];

    // If a subcategory is selected, show products assigned
    // directly to that subcategory.
    if (item.subcategory) {
      return products.filter(
        (product) =>
          String(getId(product.category)) ===
          String(item.subcategory)
      );
    }

    // If the selected main category has no subcategories,
    // show products assigned directly to that category.
    const subcategories = getSubcategories(item.category);

    if (subcategories.length === 0) {
      return products.filter(
        (product) =>
          String(getId(product.category)) ===
          String(item.category)
      );
    }

    return [];
  }

  function updateItem(index, name, value) {
    setItems((previous) =>
      previous.map((item, itemIndex) => {
        if (itemIndex !== index) return item;

        const updated = {
          ...item,
          [name]: value,
        };

        if (name === "category") {
          updated.category = value;
          updated.subcategory = "";
          updated.product = "";
          updated.unitPrice = 0;
        }

        if (name === "subcategory") {
          updated.subcategory = value;
          updated.product = "";
          updated.unitPrice = 0;
        }

        if (name === "product") {
          const selected = products.find(
            (product) => String(product._id) === String(value)
          );

          updated.unitPrice = selected?.purchasePrice || 0;
        }

        return updated;
      })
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

  const totalQuantity = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + (Number(item.quantity) || 0),
        0
      ),
    [items]
  );

  const totalAmount = useMemo(
    () =>
      items.reduce(
        (sum, item) =>
          sum +
          (Number(item.quantity) || 0) *
            (Number(item.unitPrice) || 0),
        0
      ),
    [items]
  );

  function formatCurrency(value) {
    return new Intl.NumberFormat("en-PK", {
      style: "currency",
      currency: "PKR",
      maximumFractionDigits: 2,
    }).format(value);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (correctionOf && !originalTransaction) {
      setError(
        "The original transaction could not be verified. Please reload the page."
      );
      return;
    }

    if (!form.vendor) {
      setError("Please select a supplier.");
      return;
    }

    if (!form.warehouse) {
      setError("Please select a warehouse.");
      return;
    }

    const invalidItem = items.some(
      (item) =>
        !item.product ||
        Number(item.quantity) <= 0 ||
        Number(item.unitPrice) < 0 ||
        !Number.isFinite(Number(item.quantity)) ||
        !Number.isFinite(Number(item.unitPrice))
    );

    if (invalidItem) {
      setError(
        "Please select a product and enter valid quantities and prices for every line."
      );
      return;
    }

    if (
      correctionOf &&
      !window.confirm(
        `Post this corrected Stock IN transaction for ${
          originalTransaction.transactionNumber ||
          "the original transaction"
        }? This will create a new permanent transaction linked to the reversed original.`
      )
    ) {
      return;
    }

    setSaving(true);

    try {
      const payload = {
        ...form,

        items: items.map((item) => ({
          product: item.product,
          quantity: Number(item.quantity),
          unitPrice: Number(item.unitPrice),
          remarks: item.remarks || "",
        })),
      };

      if (correctionOf) {
        payload.correctionOf = correctionOf;
      }

      const response = await fetch("/api/inventory/stock-in", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Stock In failed.");
      }

      const transactionNumber =
        data.transaction?.transactionNumber || "New transaction";

      setMessage(
        correctionOf
          ? `Correction successfully posted as ${transactionNumber}. It is linked to original transaction ${
              originalTransaction?.transactionNumber || ""
            }. Stock balances have been updated.`
          : `Successfully posted ${transactionNumber}. Stock balances have been updated.`
      );

      setForm({
        ...initialForm,
        warehouse: form.warehouse,
      });

      setItems([{ ...emptyItem }]);

      if (correctionOf) {
        setOriginalTransaction((previous) =>
          previous
            ? {
                ...previous,
                correctedByTransaction:
                  data.transaction?._id || true,
              }
            : previous
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="stock-in-loading">
        Loading Stock In module...
      </div>
    );
  }

  return (
    <div className="stock-in-page">
      <div className="stock-in-heading">
        <div>
          <div className="stock-in-breadcrumb">
            Inventory <span>/</span> Stock In
          </div>

          <h1>
            {correctionOf ? "Correct Stock In" : "Stock In"}
          </h1>

          <p>
            {correctionOf
              ? "Create a corrected transaction while preserving the original audit history."
              : "Record purchased products and increase warehouse inventory."}
          </p>
        </div>

        <div className="stock-in-heading-icon">
          <FaBox />
        </div>
      </div>

      {correctionOf && (
        <div
          className="stock-in-warning"
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "12px",
            padding: "16px",
            marginBottom: "20px",
          }}
        >
          <FaUndo style={{ marginTop: "4px", flexShrink: 0 }} />

          <div>
            <strong>Correction Mode</strong>

            <p style={{ margin: "6px 0 0" }}>
              {originalTransaction
                ? `You are correcting reversed transaction ${originalTransaction.transactionNumber || ""}. The original transaction will remain in the audit history.`
                : "Loading and verifying the original transaction..."}
            </p>

            {originalTransaction?.reversalReason && (
              <p style={{ margin: "6px 0 0" }}>
                <strong>Reversal reason:</strong>{" "}
                {originalTransaction.reversalReason}
              </p>
            )}
          </div>
        </div>
      )}

      {message && (
        <div className="stock-in-success">
          <FaCheckCircle />
          {message}
        </div>
      )}

      {error && (
        <div className="stock-in-error">
          {error}
        </div>
      )}

      {vendors.length === 0 && (
        <div className="stock-in-warning">
          No active suppliers found. Please create a supplier in Vendor
          Management before recording stock.
        </div>
      )}

      {warehouses.length === 0 && (
        <div className="stock-in-warning">
          No active warehouses found. Please create an active warehouse
          first.
        </div>
      )}

      {categories.length === 0 && (
        <div className="stock-in-warning">
          No active product categories found. Please create categories
          before recording stock.
        </div>
      )}

      {products.length === 0 && (
        <div className="stock-in-warning">
          No active products found. Please add products before recording
          stock.
        </div>
      )}

      {loadingCorrection && (
        <div className="stock-in-warning">
          <FaExclamationTriangle /> Loading original transaction details...
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="stock-in-card">
          <div className="stock-in-card-heading">
            <div>
              <h2>Transaction Information</h2>
              <p>Enter supplier and warehouse details.</p>
            </div>
          </div>

          <div className="stock-in-form-grid">
            <div className="stock-in-field">
              <label>
                <FaTruck /> Supplier <span>*</span>
              </label>

              <select
                value={form.vendor}
                onChange={(e) =>
                  updateForm("vendor", e.target.value)
                }
                required
              >
                <option value="">Select Supplier</option>

                {vendors.map((vendor) => (
                  <option key={vendor._id} value={vendor._id}>
                    {vendor.companyName
                      ? `${vendor.name} - ${vendor.companyName}`
                      : vendor.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="stock-in-field">
              <label>
                <FaWarehouse /> Warehouse <span>*</span>
              </label>

              <select
                value={form.warehouse}
                onChange={(e) =>
                  updateForm("warehouse", e.target.value)
                }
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

            <div className="stock-in-field">
              <label>
                <FaCalendarAlt /> Transaction Date <span>*</span>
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

            <div className="stock-in-field">
              <label>
                <FaFileInvoice /> Supplier Invoice / Reference
              </label>

              <input
                type="text"
                placeholder="e.g. INV-2026-001"
                value={form.referenceNumber}
                onChange={(e) =>
                  updateForm("referenceNumber", e.target.value)
                }
              />
            </div>

            <div className="stock-in-field">
              <label>Payment Status</label>

              <select
                value={form.paymentStatus}
                onChange={(e) =>
                  updateForm("paymentStatus", e.target.value)
                }
              >
                <option value="unpaid">Unpaid</option>
                <option value="paid">Paid</option>
                <option value="partial">Partial</option>
              </select>
            </div>

            <div className="stock-in-field">
              <label>Purpose</label>

              <select
                value={form.purpose}
                onChange={(e) =>
                  updateForm("purpose", e.target.value)
                }
              >
                <option value="Purchase">Purchase</option>
                <option value="Opening Stock">Opening Stock</option>
                <option value="Customer Return">Customer Return</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>
        </div>

        <div className="stock-in-card">
          <div className="stock-in-card-heading stock-in-products-heading">
            <div>
              <h2>Products Received</h2>
              <p>
                {correctionOf
                  ? "Review and correct the products and quantities."
                  : "Select a category, subcategory and product for each line."}
              </p>
            </div>

            <button
              type="button"
              className="stock-in-add-line"
              onClick={addItem}
            >
              <FaPlus /> Add Product
            </button>
          </div>

          <div className="stock-in-table-wrapper">
            <table className="stock-in-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Subcategory</th>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Quantity</th>
                  <th>Purchase Price (PKR)</th>
                  <th>Total (PKR)</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {items.map((item, index) => {
                  const selectedProduct = products.find(
                    (product) =>
                      String(product._id) === String(item.product)
                  );

                  const subcategories = getSubcategories(
                    item.category
                  );

                  const availableProducts = getProductsForItem(item);

                  const lineTotal =
                    (Number(item.quantity) || 0) *
                    (Number(item.unitPrice) || 0);

                  return (
                    <tr key={index}>
                      {/* Main Category */}

                      <td>
                        <select
                          value={item.category}
                          onChange={(e) =>
                            updateItem(
                              index,
                              "category",
                              e.target.value
                            )
                          }
                          required
                        >
                          <option value="">Select Category</option>

                          {mainCategories.map((category) => (
                            <option
                              key={category._id}
                              value={category._id}
                            >
                              {category.name}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Subcategory */}

                      <td>
                        <select
                          value={item.subcategory}
                          onChange={(e) =>
                            updateItem(
                              index,
                              "subcategory",
                              e.target.value
                            )
                          }
                          disabled={
                            !item.category ||
                            subcategories.length === 0
                          }
                          required={subcategories.length > 0}
                        >
                          <option value="">
                            {subcategories.length > 0
                              ? "Select Subcategory"
                              : "No Subcategory"}
                          </option>

                          {subcategories.map((subcategory) => (
                            <option
                              key={subcategory._id}
                              value={subcategory._id}
                            >
                              {subcategory.name}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Product */}

                      <td>
                        <select
                          value={item.product}
                          onChange={(e) =>
                            updateItem(
                              index,
                              "product",
                              e.target.value
                            )
                          }
                          disabled={
                            !item.category ||
                            (subcategories.length > 0 &&
                              !item.subcategory) ||
                            availableProducts.length === 0
                          }
                          required
                        >
                          <option value="">
                            {!item.category
                              ? "Select Category First"
                              : subcategories.length > 0 &&
                                  !item.subcategory
                                ? "Select Subcategory First"
                                : availableProducts.length === 0
                                  ? "No Products Available"
                                  : "Select Product"}
                          </option>

                          {availableProducts.map((product) => (
                            <option
                              key={product._id}
                              value={product._id}
                            >
                              {product.name}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* SKU */}

                      <td>
                        <span className="stock-in-sku">
                          {selectedProduct?.sku || "—"}
                        </span>
                      </td>

                      {/* Quantity */}

                      <td>
                        <input
                          type="number"
                          min="0.001"
                          step="0.001"
                          value={item.quantity}
                          onChange={(e) =>
                            updateItem(
                              index,
                              "quantity",
                              e.target.value
                            )
                          }
                          required
                        />
                      </td>

                      {/* Purchase Price */}

                      <td>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.unitPrice}
                          onChange={(e) =>
                            updateItem(
                              index,
                              "unitPrice",
                              e.target.value
                            )
                          }
                          required
                        />
                      </td>

                      {/* Line Total */}

                      <td>
                        <strong className="stock-in-line-total">
                          {lineTotal.toLocaleString("en-PK", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </strong>
                      </td>

                      {/* Remove */}

                      <td>
                        <button
                          type="button"
                          className="stock-in-remove-line"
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
        </div>

        <div className="stock-in-bottom-grid">
          <div className="stock-in-card">
            <div className="stock-in-card-heading">
              <div>
                <h2>Additional Information</h2>
                <p>Optional transaction notes.</p>
              </div>
            </div>

            <div className="stock-in-field">
              <label>Remarks</label>

              <textarea
                rows="4"
                placeholder="Enter additional information..."
                value={form.remarks}
                onChange={(e) =>
                  updateForm("remarks", e.target.value)
                }
              />
            </div>
          </div>

          <div className="stock-in-summary">
            <h2>Transaction Summary</h2>

            <div className="stock-in-summary-row">
              <span>Total Product Lines</span>
              <strong>{items.length}</strong>
            </div>

            <div className="stock-in-summary-row">
              <span>Total Quantity</span>
              <strong>{totalQuantity}</strong>
            </div>

            <div className="stock-in-summary-total">
              <span>Grand Total</span>
              <strong>{formatCurrency(totalAmount)}</strong>
            </div>

            <button
              type="submit"
              className="stock-in-submit"
              disabled={
                saving ||
                loadingCorrection ||
                (correctionOf && !originalTransaction) ||
                (correctionOf &&
                  Boolean(originalTransaction?.correctedByTransaction)) ||
                !vendors.length ||
                !warehouses.length ||
                !products.length
              }
            >
              {saving
                ? "Posting Transaction..."
                : correctionOf
                  ? "Post Corrected Stock In"
                  : "Post Stock In"}
            </button>

            <p className="stock-in-submit-note">
              {correctionOf
                ? "Posting creates a new transaction linked to the reversed original. The original record is never edited or deleted."
                : "Posting this transaction will immediately increase warehouse stock."}
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}