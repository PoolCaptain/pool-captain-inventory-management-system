"use client";

import { useEffect, useMemo, useState } from "react";

import {
  FaPlus,
  FaTrash,
  FaWarehouse,
  FaClipboardList,
  FaCheckCircle,
  FaExchangeAlt,
  FaArrowRight,
  FaExclamationTriangle,
  FaBoxes,
  FaLayerGroup,
  FaCheckSquare,
  FaSearch,
  FaSync,
} from "react-icons/fa";

import "./warehouse-transfer.css";

const API_URL = "/api/inventory/warehouse-transfer";

const emptyItem = {
  category: "",
  subcategory: "",
  product: "",
  quantity: 1,
  remarks: "",
};

function getToday() {
  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-PK", {
    maximumFractionDigits: 3,
  });
}

function getId(value) {
  if (!value) return "";

  if (typeof value === "object") {
    return value._id || value.id || "";
  }

  return value;
}

function getProductCategoryId(product) {
  return getId(product?.category);
}

function getCategoryParentId(category) {
  return getId(category?.parentCategory);
}

export default function WarehouseTransferPage() {
  const [data, setData] = useState({
    products: [],
    categories: [],
    warehouses: [],
    balances: [],
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [transactionNumber, setTransactionNumber] = useState("");
  const [transferReference, setTransferReference] = useState("");

  const [transferMode, setTransferMode] = useState("individual");

  const [bulkCategory, setBulkCategory] = useState("");
  const [bulkSubcategory, setBulkSubcategory] = useState("");
  const [bulkSearch, setBulkSearch] = useState("");

  const [bulkItems, setBulkItems] = useState([]);

  const [form, setForm] = useState({
    warehouse: "",
    destinationWarehouse: "",
    transactionDate: getToday(),
    referenceNumber: "",
    purpose: "INTERNAL STOCK TRANSFER",
    remarks: "",
  });

  const [items, setItems] = useState([{ ...emptyItem }]);

  // ======================================================
  // LOAD DATA
  // ======================================================

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL, {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load warehouse transfer data."
        );
      }

      const loadedData = {
        products: result.products || [],
        categories: result.categories || [],
        warehouses: result.warehouses || [],
        balances: result.balances || [],
      };

      setData(loadedData);

      const defaultWarehouse = loadedData.warehouses.find(
        (warehouse) => warehouse.isDefault
      );

      setForm((previous) => ({
        ...previous,
        warehouse:
          previous.warehouse || defaultWarehouse?._id || "",
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // ======================================================
  // CATEGORY HELPERS
  // ======================================================

  const mainCategories = useMemo(() => {
    return data.categories.filter(
      (category) => !getCategoryParentId(category)
    );
  }, [data.categories]);

  function getSubcategories(categoryId) {
    if (!categoryId) return [];

    return data.categories.filter(
      (category) =>
        String(getCategoryParentId(category)) ===
        String(categoryId)
    );
  }

  function getProductsForItem(item) {
    if (!item.category) return [];

    const subcategories = getSubcategories(item.category);

    if (subcategories.length > 0) {
      if (!item.subcategory) return [];

      return data.products.filter(
        (product) =>
          String(getProductCategoryId(product)) ===
          String(item.subcategory)
      );
    }

    return data.products.filter(
      (product) =>
        String(getProductCategoryId(product)) ===
        String(item.category)
    );
  }

  function getProduct(productId) {
    return data.products.find(
      (product) =>
        String(product._id) === String(productId)
    );
  }

  // ======================================================
  // STOCK BALANCE
  // ======================================================

  function getAvailableStock(productId) {
    if (!productId || !form.warehouse) return 0;

    const balance = data.balances.find(
      (item) =>
        String(getId(item.product)) === String(productId) &&
        String(getId(item.warehouse)) ===
          String(form.warehouse)
    );

    return Number(balance?.availableQuantity || 0);
  }

  const sourceStockProducts = useMemo(() => {
    if (!form.warehouse) return [];

    return data.products
      .map((product) => ({
        ...product,
        availableQuantity: getAvailableStock(product._id),
      }))
      .filter((product) => product.availableQuantity > 0);
  }, [data.products, data.balances, form.warehouse]);

  // ======================================================
  // BULK CATEGORY FILTER
  // ======================================================

  const bulkSubcategories = useMemo(() => {
    return getSubcategories(bulkCategory);
  }, [bulkCategory, data.categories]);

  const bulkCategoryProducts = useMemo(() => {
    if (!bulkCategory) return [];

    let filtered = sourceStockProducts;

    if (bulkSubcategories.length > 0) {
      if (!bulkSubcategory) return [];

      filtered = filtered.filter(
        (product) =>
          String(getProductCategoryId(product)) ===
          String(bulkSubcategory)
      );
    } else {
      filtered = filtered.filter(
        (product) =>
          String(getProductCategoryId(product)) ===
          String(bulkCategory)
      );
    }

    if (bulkSearch.trim()) {
      const search = bulkSearch.toLowerCase();

      filtered = filtered.filter((product) =>
        [
          product.name,
          product.sku,
          product.brand?.name,
          product.category?.name,
        ]
          .filter(Boolean)
          .some((value) =>
            String(value).toLowerCase().includes(search)
          )
      );
    }

    return filtered;
  }, [
    sourceStockProducts,
    bulkCategory,
    bulkSubcategory,
    bulkSubcategories.length,
    bulkSearch,
  ]);

  // ======================================================
  // SELECTED BULK PRODUCTS
  // ======================================================

  function isBulkProductSelected(productId) {
    return bulkItems.some(
      (item) => String(item.product) === String(productId)
    );
  }

  function toggleBulkProduct(product) {
    setBulkItems((previous) => {
      const exists = previous.some(
        (item) =>
          String(item.product) === String(product._id)
      );

      if (exists) {
        return previous.filter(
          (item) =>
            String(item.product) !== String(product._id)
        );
      }

      return [
        ...previous,
        {
          product: product._id,
          quantity: product.availableQuantity,
          remarks: "",
        },
      ];
    });
  }

  function updateBulkQuantity(productId, quantity) {
    setBulkItems((previous) =>
      previous.map((item) =>
        String(item.product) === String(productId)
          ? { ...item, quantity }
          : item
      )
    );
  }

  function updateBulkRemarks(productId, remarks) {
    setBulkItems((previous) =>
      previous.map((item) =>
        String(item.product) === String(productId)
          ? { ...item, remarks }
          : item
      )
    );
  }

  function selectAllCategoryProducts() {
    const visibleProducts = bulkCategoryProducts;

    setBulkItems((previous) => {
      const updated = [...previous];

      visibleProducts.forEach((product) => {
        const exists = updated.some(
          (item) =>
            String(item.product) === String(product._id)
        );

        if (!exists) {
          updated.push({
            product: product._id,
            quantity: product.availableQuantity,
            remarks: "",
          });
        }
      });

      return updated;
    });
  }

  function clearBulkSelection() {
    setBulkItems([]);
  }

  // ======================================================
  // TRANSFER ALL STOCK
  // ======================================================

  function prepareAllStockTransfer() {
    if (!form.warehouse) {
      setError("Please select a source warehouse first.");
      return;
    }

    if (sourceStockProducts.length === 0) {
      setError(
        "There is no available stock in the selected source warehouse."
      );
      return;
    }

    const confirmed = window.confirm(
      `Prepare transfer of ALL available stock?\n\nProducts: ${
        sourceStockProducts.length
      }\nTotal Quantity: ${formatNumber(
        sourceStockProducts.reduce(
          (total, product) =>
            total + product.availableQuantity,
          0
        )
      )}\n\nProducts with zero available stock will be ignored.`
    );

    if (!confirmed) return;

    setBulkItems(
      sourceStockProducts.map((product) => ({
        product: product._id,
        quantity: product.availableQuantity,
        remarks: "",
      }))
    );

    setTransferMode("bulk");
    setBulkCategory("");
    setBulkSubcategory("");
    setBulkSearch("");

    setError("");
    setSuccess("");
  }

  // ======================================================
  // BULK TOTALS
  // ======================================================

  const bulkTotalQuantity = useMemo(() => {
    return bulkItems.reduce(
      (total, item) =>
        total + Number(item.quantity || 0),
      0
    );
  }, [bulkItems]);

  const activeItems =
    transferMode === "individual"
      ? items
      : bulkItems.map((item) => ({
          ...item,
          category: "",
          subcategory: "",
        }));

  const totalQuantity = useMemo(() => {
    return activeItems.reduce(
      (total, item) =>
        total + Number(item.quantity || 0),
      0
    );
  }, [activeItems]);

  // ======================================================
  // WAREHOUSE DETAILS
  // ======================================================

  const selectedSourceWarehouse = data.warehouses.find(
    (warehouse) =>
      String(warehouse._id) === String(form.warehouse)
  );

  const selectedDestinationWarehouse = data.warehouses.find(
    (warehouse) =>
      String(warehouse._id) ===
      String(form.destinationWarehouse)
  );

  // ======================================================
  // FORM FUNCTIONS
  // ======================================================

  function updateForm(field, value) {
    setForm((previous) => {
      const updated = {
        ...previous,
        [field]: value,
      };

      if (field === "warehouse") {
        updated.destinationWarehouse = "";
      }

      return updated;
    });

    if (field === "warehouse") {
      setBulkItems([]);
      setBulkCategory("");
      setBulkSubcategory("");
    }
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
      previous.filter(
        (_, itemIndex) => itemIndex !== index
      )
    );
  }

  function updateItem(index, field, value) {
    setItems((previous) =>
      previous.map((item, itemIndex) => {
        if (itemIndex !== index) return item;

        const updated = {
          ...item,
          [field]: value,
        };

        if (field === "category") {
          updated.subcategory = "";
          updated.product = "";
        }

        if (field === "subcategory") {
          updated.product = "";
        }

        return updated;
      })
    );
  }

  function changeTransferMode(mode) {
    setTransferMode(mode);
    setError("");
    setSuccess("");

    if (mode === "individual") {
      return;
    }

    if (mode === "bulk") {
      setBulkItems([]);
      setBulkCategory("");
      setBulkSubcategory("");
      setBulkSearch("");
    }
  }

  // ======================================================
  // VALIDATE TRANSFER
  // ======================================================

  function validateTransfer() {
    if (!form.warehouse) {
      return "Please select the source warehouse.";
    }

    if (!form.destinationWarehouse) {
      return "Please select the destination warehouse.";
    }

    if (
      String(form.warehouse) ===
      String(form.destinationWarehouse)
    ) {
      return "Source and destination warehouses must be different.";
    }

    if (!form.transactionDate) {
      return "Please select the transfer date.";
    }

    if (activeItems.length === 0) {
      return "Please select at least one product to transfer.";
    }

    for (const item of activeItems) {
      if (transferMode === "individual") {
        if (!item.category) {
          return "Please select a main category in every product row.";
        }

        const subcategories = getSubcategories(item.category);

        if (
          subcategories.length > 0 &&
          !item.subcategory
        ) {
          return "Please select a subcategory in every product row.";
        }
      }

      if (!item.product) {
        return "Please select a product.";
      }

      const quantity = Number(item.quantity);

      if (
        !Number.isFinite(quantity) ||
        quantity <= 0
      ) {
        return "Transfer quantity must be greater than zero.";
      }

      const available = getAvailableStock(item.product);

      if (quantity > available) {
        const product = getProduct(item.product);

        return `Insufficient stock for ${
          product?.name || "selected product"
        }. Available quantity: ${formatNumber(available)}.`;
      }
    }

    const productQuantities = {};

    for (const item of activeItems) {
      productQuantities[item.product] =
        (productQuantities[item.product] || 0) +
        Number(item.quantity);
    }

    for (const [productId, quantity] of Object.entries(
      productQuantities
    )) {
      const available = getAvailableStock(productId);

      if (quantity > available) {
        const product = getProduct(productId);

        return `Combined transfer quantity for ${
          product?.name || "selected product"
        } exceeds available stock. Available: ${formatNumber(
          available
        )}.`;
      }
    }

    return "";
  }

  // ======================================================
  // SUBMIT TRANSFER
  // ======================================================

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setTransactionNumber("");
    setTransferReference("");

    const validationError = validateTransfer();

    if (validationError) {
      setError(validationError);
      return;
    }

    const confirmed = window.confirm(
      `Confirm warehouse transfer?\n\nFrom: ${
        selectedSourceWarehouse?.name || ""
      }\nTo: ${
        selectedDestinationWarehouse?.name || ""
      }\nProducts: ${activeItems.length}\nTotal Quantity: ${formatNumber(
        totalQuantity
      )}\n\nStock will be deducted from the source warehouse and added to the destination warehouse.`
    );

    if (!confirmed) return;

    try {
      setSaving(true);

      const payload = {
        ...form,

        items: activeItems.map((item) => ({
          product: item.product,
          quantity: Number(item.quantity),
          remarks: item.remarks || "",
        })),
      };

      const response = await fetch(API_URL, {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Warehouse transfer failed."
        );
      }

      setTransactionNumber(
        result.transaction?.transactionNumber || ""
      );

      setTransferReference(
        result.transaction?.transferReference || ""
      );

      setSuccess(
        result.message ||
          "Warehouse transfer successfully posted."
      );

      setItems([{ ...emptyItem }]);
      setBulkItems([]);

      setTransferMode("individual");
      setBulkCategory("");
      setBulkSubcategory("");
      setBulkSearch("");

      setForm((previous) => ({
        ...previous,
        referenceNumber: "",
        remarks: "",
        transactionDate: getToday(),
      }));

      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // ======================================================
  // LOADING SCREEN
  // ======================================================

  if (loading) {
    return (
      <div className="warehouse-transfer-loading">
        Loading Warehouse Transfer...
      </div>
    );
  }

  // ======================================================
  // PAGE
  // ======================================================

  return (
    <div className="warehouse-transfer-page">

      {/* PAGE HEADING */}

      <div className="warehouse-transfer-heading">
        <div>
          <div className="warehouse-transfer-breadcrumb">
            Inventory / Warehouse Transfer
          </div>

          <h1>Warehouse Transfer</h1>

          <p>
            Move inventory between warehouses while maintaining
            accurate stock balances and transaction history.
          </p>
        </div>

        <div className="warehouse-transfer-heading-icon">
          <FaExchangeAlt />
        </div>
      </div>

      {/* ERROR */}

      {error && (
        <div className="warehouse-transfer-alert error">
          <FaExclamationTriangle />
          <span>{error}</span>
        </div>
      )}

      {/* SUCCESS */}

      {success && (
        <div className="warehouse-transfer-alert success">
          <FaCheckCircle />

          <div>
            <strong>{success}</strong>

            {transactionNumber && (
              <span>
                Transaction No: {transactionNumber}
              </span>
            )}

            {transferReference && (
              <span>
                Transfer Reference: {transferReference}
              </span>
            )}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit}>

        {/* TRANSFER DETAILS */}

        <section className="warehouse-transfer-panel">

          <div className="warehouse-transfer-section-heading">
            <div className="warehouse-transfer-section-icon">
              <FaWarehouse />
            </div>

            <div>
              <h3>Transfer Details</h3>

              <p>
                Select the source and destination warehouses.
              </p>
            </div>
          </div>

          <div className="warehouse-transfer-form-grid">

            <div className="warehouse-transfer-field">
              <label>
                Source Warehouse <span>*</span>
              </label>

              <select
                value={form.warehouse}
                onChange={(event) =>
                  updateForm("warehouse", event.target.value)
                }
                required
              >
                <option value="">
                  Select Source Warehouse
                </option>

                {data.warehouses.map((warehouse) => (
                  <option
                    key={warehouse._id}
                    value={warehouse._id}
                  >
                    {warehouse.name}
                    {warehouse.isDefault ? " (Default)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="warehouse-transfer-arrow">
              <FaArrowRight />
            </div>

            <div className="warehouse-transfer-field">
              <label>
                Destination Warehouse <span>*</span>
              </label>

              <select
                value={form.destinationWarehouse}
                onChange={(event) =>
                  updateForm(
                    "destinationWarehouse",
                    event.target.value
                  )
                }
                required
                disabled={!form.warehouse}
              >
                <option value="">
                  Select Destination Warehouse
                </option>

                {data.warehouses
                  .filter(
                    (warehouse) =>
                      String(warehouse._id) !==
                      String(form.warehouse)
                  )
                  .map((warehouse) => (
                    <option
                      key={warehouse._id}
                      value={warehouse._id}
                    >
                      {warehouse.name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="warehouse-transfer-field">
              <label>
                Transaction Date <span>*</span>
              </label>

              <input
                type="date"
                value={form.transactionDate}
                onChange={(event) =>
                  updateForm(
                    "transactionDate",
                    event.target.value
                  )
                }
                required
              />
            </div>

            <div className="warehouse-transfer-field">
              <label>Reference Number</label>

              <input
                type="text"
                placeholder="e.g. PC-TRANSFER-001"
                value={form.referenceNumber}
                onChange={(event) =>
                  updateForm(
                    "referenceNumber",
                    event.target.value
                  )
                }
              />
            </div>

            <div className="warehouse-transfer-field">
              <label>Transfer Purpose</label>

              <select
                value={form.purpose}
                onChange={(event) =>
                  updateForm("purpose", event.target.value)
                }
              >
                <option value="INTERNAL STOCK TRANSFER">
                  Internal Stock Transfer
                </option>

                <option value="WAREHOUSE RELOCATION">
                  Warehouse Relocation
                </option>

                <option value="PROJECT STOCK ALLOCATION">
                  Project Stock Allocation
                </option>

                <option value="STOCK REBALANCING">
                  Stock Rebalancing
                </option>

                <option value="OTHER">Other</option>
              </select>
            </div>

            <div className="warehouse-transfer-field full">
              <label>Additional Remarks</label>

              <textarea
                rows="3"
                placeholder="Enter transfer notes or additional information..."
                value={form.remarks}
                onChange={(event) =>
                  updateForm("remarks", event.target.value)
                }
              />
            </div>

          </div>

          {/* WAREHOUSE SUMMARY */}

          <div className="warehouse-transfer-route">

            <div className="warehouse-transfer-route-card">
              <span>FROM</span>
              <FaWarehouse />

              <strong>
                {selectedSourceWarehouse?.name ||
                  "Source Warehouse"}
              </strong>

              <small>Stock will be deducted</small>
            </div>

            <div className="warehouse-transfer-route-arrow">
              <FaArrowRight />
            </div>

            <div className="warehouse-transfer-route-card destination">
              <span>TO</span>
              <FaWarehouse />

              <strong>
                {selectedDestinationWarehouse?.name ||
                  "Destination Warehouse"}
              </strong>

              <small>Stock will be received</small>
            </div>

          </div>

        </section>

        {/* PRODUCT SELECTION */}

        <section className="warehouse-transfer-panel">

          <div className="warehouse-transfer-section-heading">
            <div className="warehouse-transfer-section-icon">
              <FaClipboardList />
            </div>

            <div>
              <h3>Products to Transfer</h3>

              <p>
                Choose how you want to transfer your inventory.
              </p>
            </div>
          </div>

          {/* TRANSFER MODES */}

          <div className="warehouse-transfer-modes">

            <button
              type="button"
              className={
                transferMode === "individual"
                  ? "warehouse-transfer-mode active"
                  : "warehouse-transfer-mode"
              }
              onClick={() => changeTransferMode("individual")}
            >
              <FaPlus />
              <strong>Individual Products</strong>
              <small>Add products one by one</small>
            </button>

            <button
              type="button"
              className={
                transferMode === "bulk"
                  ? "warehouse-transfer-mode active"
                  : "warehouse-transfer-mode"
              }
              onClick={() => changeTransferMode("bulk")}
            >
              <FaLayerGroup />
              <strong>Category / Selected Products</strong>
              <small>Select multiple products</small>
            </button>

            <button
              type="button"
              className="warehouse-transfer-mode all-stock"
              onClick={prepareAllStockTransfer}
              disabled={
                !form.warehouse ||
                sourceStockProducts.length === 0
              }
            >
              <FaBoxes />
              <strong>Transfer All Stock</strong>
              <small>Transfer all available inventory</small>
            </button>

          </div>

          {!form.warehouse && (
            <div className="warehouse-transfer-info">
              Please select a source warehouse to view available stock.
            </div>
          )}

          {/* INDIVIDUAL PRODUCT MODE */}

          {transferMode === "individual" && (
            <>
              <div className="warehouse-transfer-products-heading">
                <div>
                  <strong>Individual Product Selection</strong>

                  <p>
                    Add each product and enter its transfer quantity.
                  </p>
                </div>

                <button
                  type="button"
                  className="warehouse-transfer-add-button"
                  onClick={addItem}
                >
                  <FaPlus />
                  Add Product
                </button>
              </div>

              <div className="warehouse-transfer-table-wrapper">
                <table className="warehouse-transfer-table">

                  <thead>
                    <tr>
                      <th>Main Category</th>
                      <th>Subcategory</th>
                      <th>Product</th>
                      <th>SKU</th>
                      <th>Available Stock</th>
                      <th>Transfer Qty</th>
                      <th>Product Remarks</th>
                      <th></th>
                    </tr>
                  </thead>

                  <tbody>
                    {items.map((item, index) => {
                      const product = getProduct(item.product);

                      const available = getAvailableStock(
                        item.product
                      );

                      const subcategories = getSubcategories(
                        item.category
                      );

                      const filteredProducts = getProductsForItem(
                        item
                      );

                      const hasSubcategories =
                        subcategories.length > 0;

                      return (
                        <tr key={index}>

                          <td>
                            <select
                              value={item.category}
                              onChange={(event) =>
                                updateItem(
                                  index,
                                  "category",
                                  event.target.value
                                )
                              }
                              required
                            >
                              <option value="">
                                Select Category
                              </option>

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

                          <td>
                            <select
                              value={item.subcategory}
                              onChange={(event) =>
                                updateItem(
                                  index,
                                  "subcategory",
                                  event.target.value
                                )
                              }
                              disabled={
                                !item.category ||
                                !hasSubcategories
                              }
                              required={hasSubcategories}
                            >
                              <option value="">
                                {!item.category
                                  ? "Select Category First"
                                  : hasSubcategories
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

                          <td>
                            <select
                              value={item.product}
                              onChange={(event) =>
                                updateItem(
                                  index,
                                  "product",
                                  event.target.value
                                )
                              }
                              disabled={
                                !item.category ||
                                (hasSubcategories &&
                                  !item.subcategory)
                              }
                              required
                            >
                              <option value="">
                                {!item.category
                                  ? "Select Category First"
                                  : hasSubcategories &&
                                      !item.subcategory
                                    ? "Select Subcategory First"
                                    : filteredProducts.length === 0
                                      ? "No Products Found"
                                      : "Select Product"}
                              </option>

                              {filteredProducts.map(
                                (productOption) => (
                                  <option
                                    key={productOption._id}
                                    value={productOption._id}
                                  >
                                    {productOption.name}
                                  </option>
                                )
                              )}
                            </select>

                            {product && (
                              <small className="warehouse-transfer-product-meta">
                                {product.category?.name || ""}

                                {product.brand?.name
                                  ? ` · ${product.brand.name}`
                                  : ""}
                              </small>
                            )}
                          </td>

                          <td>
                            <strong>{product?.sku || "-"}</strong>
                          </td>

                          <td>
                            <span
                              className={
                                available > 0
                                  ? "warehouse-transfer-available"
                                  : "warehouse-transfer-unavailable"
                              }
                            >
                              {formatNumber(available)}
                            </span>
                          </td>

                          <td>
                            <input
                              type="number"
                              min="0.001"
                              step="0.001"
                              value={item.quantity}
                              onChange={(event) =>
                                updateItem(
                                  index,
                                  "quantity",
                                  event.target.value
                                )
                              }
                              required
                            />

                            {Number(item.quantity) > available && (
                              <small className="warehouse-transfer-stock-warning">
                                Exceeds available stock
                              </small>
                            )}
                          </td>

                          <td>
                            <input
                              type="text"
                              placeholder="Optional remarks"
                              value={item.remarks}
                              onChange={(event) =>
                                updateItem(
                                  index,
                                  "remarks",
                                  event.target.value
                                )
                              }
                            />
                          </td>

                          <td>
                            <button
                              type="button"
                              className="warehouse-transfer-delete-button"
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
            </>
          )}

          {/* BULK PRODUCT MODE */}

          {transferMode === "bulk" && (
            <div className="warehouse-transfer-bulk">

              <div className="warehouse-transfer-bulk-heading">
                <div>
                  <h3>Bulk Product Selection</h3>

                  <p>
                    Select a category to load its available products.
                    You can select all products or choose individual
                    products.
                  </p>
                </div>

                <button
                  type="button"
                  className="warehouse-transfer-reset-button"
                  onClick={clearBulkSelection}
                >
                  <FaSync />
                  Clear Selection
                </button>
              </div>

              {/* CATEGORY FILTERS */}

              <div className="warehouse-transfer-bulk-filters">

                <div className="warehouse-transfer-field">
                  <label>Main Category</label>

                  <select
                    value={bulkCategory}
                    onChange={(event) => {
                      setBulkCategory(event.target.value);
                      setBulkSubcategory("");
                    }}
                  >
                    <option value="">Select Main Category</option>

                    {mainCategories.map((category) => (
                      <option
                        key={category._id}
                        value={category._id}
                      >
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="warehouse-transfer-field">
                  <label>Subcategory</label>

                  <select
                    value={bulkSubcategory}
                    onChange={(event) =>
                      setBulkSubcategory(event.target.value)
                    }
                    disabled={
                      !bulkCategory ||
                      bulkSubcategories.length === 0
                    }
                  >
                    <option value="">
                      {bulkSubcategories.length > 0
                        ? "Select Subcategory"
                        : "No Subcategory"}
                    </option>

                    {bulkSubcategories.map((subcategory) => (
                      <option
                        key={subcategory._id}
                        value={subcategory._id}
                      >
                        {subcategory.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="warehouse-transfer-field">
                  <label>Search Products</label>

                  <div className="warehouse-transfer-search">
                    <FaSearch />

                    <input
                      type="text"
                      placeholder="Search name, SKU or brand..."
                      value={bulkSearch}
                      onChange={(event) =>
                        setBulkSearch(event.target.value)
                      }
                    />
                  </div>
                </div>

              </div>

              {/* CATEGORY PRODUCT LIST */}

              {bulkCategory && (
                <>
                  <div className="warehouse-transfer-bulk-toolbar">

                    <div>
                      <strong>
                        {bulkCategoryProducts.length} Available Products
                      </strong>

                      <small>
                        {bulkCategoryProducts.filter((product) =>
                          isBulkProductSelected(product._id)
                        ).length} selected in this view
                      </small>
                    </div>

                    <button
                      type="button"
                      className="warehouse-transfer-select-all-button"
                      onClick={selectAllCategoryProducts}
                      disabled={bulkCategoryProducts.length === 0}
                    >
                      <FaCheckSquare />
                      Select All Products
                    </button>

                  </div>

                  {bulkSubcategories.length > 0 &&
                    !bulkSubcategory && (
                      <div className="warehouse-transfer-info">
                        Please select a subcategory to display products.
                      </div>
                    )}

                  {bulkCategoryProducts.length === 0 &&
                    (!bulkSubcategories.length ||
                      bulkSubcategory) && (
                      <div className="warehouse-transfer-info">
                        No products with available stock were found
                        in this selection.
                      </div>
                    )}

                  {bulkCategoryProducts.length > 0 && (
                    <div className="warehouse-transfer-table-wrapper">
                      <table className="warehouse-transfer-table bulk-table">

                        <thead>
                          <tr>
                            <th>Select</th>
                            <th>Product</th>
                            <th>SKU</th>
                            <th>Brand</th>
                            <th>Available Stock</th>
                            <th>Transfer Quantity</th>
                            <th>Remarks</th>
                          </tr>
                        </thead>

                        <tbody>
                          {bulkCategoryProducts.map((product) => {
                            const selected = isBulkProductSelected(
                              product._id
                            );

                            const selectedItem = bulkItems.find(
                              (item) =>
                                String(item.product) ===
                                String(product._id)
                            );

                            return (
                              <tr key={product._id}>

                                <td>
                                  <input
                                    type="checkbox"
                                    checked={selected}
                                    onChange={() =>
                                      toggleBulkProduct(product)
                                    }
                                  />
                                </td>

                                <td>
                                  <strong>{product.name}</strong>
                                </td>

                                <td>{product.sku || "-"}</td>

                                <td>
                                  {product.brand?.name || "-"}
                                </td>

                                <td>
                                  <span className="warehouse-transfer-available">
                                    {formatNumber(
                                      product.availableQuantity
                                    )}
                                  </span>
                                </td>

                                <td>
                                  <input
                                    type="number"
                                    min="0.001"
                                    step="0.001"
                                    disabled={!selected}
                                    value={
                                      selectedItem?.quantity ?? ""
                                    }
                                    onChange={(event) =>
                                      updateBulkQuantity(
                                        product._id,
                                        event.target.value
                                      )
                                    }
                                    placeholder="Quantity"
                                  />
                                </td>

                                <td>
                                  <input
                                    type="text"
                                    disabled={!selected}
                                    value={
                                      selectedItem?.remarks || ""
                                    }
                                    onChange={(event) =>
                                      updateBulkRemarks(
                                        product._id,
                                        event.target.value
                                      )
                                    }
                                    placeholder="Optional"
                                  />
                                </td>

                              </tr>
                            );
                          })}
                        </tbody>

                      </table>
                    </div>
                  )}
                </>
              )}

              {!bulkCategory && (
                <div className="warehouse-transfer-info">
                  Select a main category above to view products with
                  available stock.
                </div>
              )}

            </div>
          )}

          {/* ALL STOCK MODE INFORMATION */}

          {transferMode === "bulk" &&
            bulkItems.length > 0 &&
            !bulkCategory && (
              <div className="warehouse-transfer-all-stock-notice">
                <FaCheckCircle />

                <div>
                  <strong>
                    Bulk transfer prepared
                  </strong>

                  <p>
                    {bulkItems.length} products selected. All available
                    quantities have been loaded. You can adjust individual
                    quantities below before confirming.
                  </p>
                </div>
              </div>
            )}

          {/* BULK SELECTED SUMMARY */}

          {transferMode === "bulk" && bulkItems.length > 0 && (
            <div className="warehouse-transfer-selected-summary">

              <div>
                <span>Selected Products</span>
                <strong>{bulkItems.length}</strong>
              </div>

              <div>
                <span>Total Transfer Quantity</span>
                <strong>{formatNumber(bulkTotalQuantity)}</strong>
              </div>

            </div>
          )}

          {/* BULK SELECTED PRODUCTS EDIT TABLE */}

          {transferMode === "bulk" && bulkItems.length > 0 && (
            <div className="warehouse-transfer-selected-list">

              <h3>Selected Products – Transfer Details</h3>

              <div className="warehouse-transfer-table-wrapper">
                <table className="warehouse-transfer-table">

                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>SKU</th>
                      <th>Available Stock</th>
                      <th>Transfer Quantity</th>
                      <th>Remarks</th>
                      <th></th>
                    </tr>
                  </thead>

                  <tbody>
                    {bulkItems.map((item) => {
                      const product = getProduct(item.product);

                      const available = getAvailableStock(
                        item.product
                      );

                      return (
                        <tr key={item.product}>

                          <td>
                            <strong>
                              {product?.name || "Product"}
                            </strong>
                          </td>

                          <td>{product?.sku || "-"}</td>

                          <td>
                            <span className="warehouse-transfer-available">
                              {formatNumber(available)}
                            </span>
                          </td>

                          <td>
                            <input
                              type="number"
                              min="0.001"
                              step="0.001"
                              value={item.quantity}
                              onChange={(event) =>
                                updateBulkQuantity(
                                  item.product,
                                  event.target.value
                                )
                              }
                            />

                            {Number(item.quantity) > available && (
                              <small className="warehouse-transfer-stock-warning">
                                Exceeds available stock
                              </small>
                            )}
                          </td>

                          <td>
                            <input
                              type="text"
                              placeholder="Optional remarks"
                              value={item.remarks}
                              onChange={(event) =>
                                updateBulkRemarks(
                                  item.product,
                                  event.target.value
                                )
                              }
                            />
                          </td>

                          <td>
                            <button
                              type="button"
                              className="warehouse-transfer-delete-button"
                              onClick={() =>
                                setBulkItems((previous) =>
                                  previous.filter(
                                    (entry) =>
                                      String(entry.product) !==
                                      String(item.product)
                                  )
                                )
                              }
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
          )}

          {/* TOTALS */}

          <div className="warehouse-transfer-summary">

            <div>
              <span>Total Products</span>
              <strong>{activeItems.length}</strong>
            </div>

            <div>
              <span>Total Transfer Quantity</span>
              <strong>{formatNumber(totalQuantity)}</strong>
            </div>

          </div>

        </section>

        {/* SUBMIT */}

        <div className="warehouse-transfer-submit-area">

          <div>
            <span>Internal Stock Movement</span>

            <strong>Warehouse Transfer</strong>

            <small>
              Company-wide stock quantity remains unchanged.
            </small>
          </div>

          <button
            type="submit"
            disabled={
              saving ||
              activeItems.length === 0 ||
              data.products.length === 0 ||
              data.warehouses.length < 2
            }
          >
            {saving
              ? "Processing Transfer..."
              : "Confirm Warehouse Transfer"}
          </button>

        </div>

      </form>
    </div>
  );
}