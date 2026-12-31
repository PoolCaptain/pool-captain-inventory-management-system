"use client";

import { useEffect, useMemo, useState } from "react";

import {
  FaPlus,
  FaTrash,
  FaBoxOpen,
  FaWarehouse,
  FaClipboardList,
  FaCheckCircle,
  FaUser,
  FaMapMarkerAlt,
  FaUndo,
  FaExclamationTriangle,
} from "react-icons/fa";

import "./stock-out.css";

const API_URL = "/api/inventory/stock-out";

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

function findTransaction(data, transactionId) {
  if (!data) return null;

  const possibleLists = [
    data.transactions,
    data.history,
    data.stockHistory,
    data.results,
    data.data,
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

  if (
    data.transaction &&
    String(data.transaction._id) === String(transactionId)
  ) {
    return data.transaction;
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

function getProductCategoryId(product) {
  return getId(product?.category);
}

function getCategoryParentId(category) {
  return getId(category?.parentCategory);
}

export default function StockOutPage() {
  const [data, setData] = useState({
    products: [],
    categories: [],
    clients: [],
    projects: [],
    warehouses: [],
    balances: [],
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadingCorrection, setLoadingCorrection] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [transactionNumber, setTransactionNumber] = useState("");

  const [correctionOf, setCorrectionOf] = useState("");
  const [originalTransaction, setOriginalTransaction] = useState(null);

  const [form, setForm] = useState({
    warehouse: "",
    client: "",
    project: "",
    transactionDate: getToday(),
    referenceNumber: "",
    purpose: "PROJECT SUPPLY",

    receiverName: "",
    receiverPhone: "",
    issuedTo: "",
    destinationAddress: "",
    deliveryNotes: "",

    remarks: "",
  });

  const [items, setItems] = useState([
    { ...emptyItem },
  ]);

  // ======================================================
  // LOAD DATA
  // ======================================================

  async function loadData(correctionId = "") {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL, {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load data.");
      }

      const loadedData = {
        products: result.products || [],
        categories: result.categories || [],
        clients: result.clients || [],
        projects: result.projects || [],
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

      if (correctionId) {
        await loadOriginalTransaction(correctionId, loadedData);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // ======================================================
  // LOAD ORIGINAL TRANSACTION FOR CORRECTION
  // ======================================================

  async function loadOriginalTransaction(transactionId, loadedData) {
    try {
      setLoadingCorrection(true);
      setError("");

      const response = await fetch(
        "/api/inventory/stock-history",
        {
          cache: "no-store",
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load original transaction."
        );
      }

      const original = findTransaction(result, transactionId);

      if (!original) {
        throw new Error(
          "Original transaction was not found in Stock History. Please open Stock History and try again."
        );
      }

      const originalType =
        original.transactionType || original.type;

      if (originalType !== "STOCK_OUT") {
        throw new Error(
          "Only a reversed Stock OUT transaction can be corrected here."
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

      const warehouseId = getId(original.warehouse);
      const clientId = getId(original.client);
      const projectId = getId(original.project);

      const warehouseExists = loadedData.warehouses.some(
        (warehouse) =>
          String(warehouse._id) === String(warehouseId)
      );

      const clientExists = loadedData.clients.some(
        (client) =>
          String(client._id) === String(clientId)
      );

      const projectExists = loadedData.projects.some(
        (project) =>
          String(project._id) === String(projectId)
      );

      setOriginalTransaction(original);

      setForm({
        warehouse: warehouseExists ? warehouseId : "",
        client: clientExists ? clientId : "",
        project: projectExists ? projectId : "",

        transactionDate: original.transactionDate
          ? new Date(original.transactionDate)
              .toISOString()
              .slice(0, 10)
          : getToday(),

        referenceNumber: original.referenceNumber || "",
        purpose: original.purpose || "PROJECT SUPPLY",

        receiverName: original.receiverName || "",
        receiverPhone: original.receiverPhone || "",
        issuedTo: original.issuedTo || "",

        destinationAddress: original.destinationAddress || "",
        deliveryNotes: original.deliveryNotes || "",

        remarks: original.remarks || "",
      });

      const originalItems = (original.items || []).map((item) => {
        const productId = getId(item.product);

        const selectedProduct = loadedData.products.find(
          (product) =>
            String(product._id) === String(productId)
        );

        const categoryId = getProductCategoryId(selectedProduct);

        const category = loadedData.categories.find(
          (entry) =>
            String(entry._id) === String(categoryId)
        );

        const parentCategoryId = getCategoryParentId(category);

        const hasParent = Boolean(parentCategoryId);

        return {
          category: hasParent
            ? parentCategoryId
            : categoryId,

          subcategory: hasParent
            ? categoryId
            : "",

          product: selectedProduct ? productId : "",

          quantity: Number(item.quantity) || 1,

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

  // ======================================================
  // INITIAL LOAD
  // ======================================================

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    const correctionId = params.get("correctionOf") || "";

    setCorrectionOf(correctionId);

    loadData(correctionId);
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

    // If the main category has subcategories,
    // require the user to select one first.

    if (subcategories.length > 0) {
      if (!item.subcategory) return [];

      return data.products.filter(
        (product) =>
          String(getProductCategoryId(product)) ===
          String(item.subcategory)
      );
    }

    // If there are no subcategories,
    // show products directly assigned to the main category.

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

  // ======================================================
  // TOTAL QUANTITY
  // ======================================================

  const totalQuantity = useMemo(() => {
    return items.reduce(
      (total, item) =>
        total + Number(item.quantity || 0),
      0
    );
  }, [items]);

  // ======================================================
  // FORM FUNCTIONS
  // ======================================================

  function updateForm(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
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

        // Main category changed:
        // reset subcategory and product.

        if (field === "category") {
          updated.subcategory = "";
          updated.product = "";
        }

        // Subcategory changed:
        // reset selected product.

        if (field === "subcategory") {
          updated.product = "";
        }

        return updated;
      })
    );
  }

  // ======================================================
  // SUBMIT STOCK OUT
  // ======================================================

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setTransactionNumber("");

    if (correctionOf && !originalTransaction) {
      setError(
        "The original transaction could not be verified. Please reload the page."
      );

      return;
    }

    if (!form.warehouse) {
      setError("Please select a warehouse.");
      return;
    }

    if (
      correctionOf &&
      String(form.warehouse) !==
        String(getId(originalTransaction?.warehouse))
    ) {
      setError(
        "The warehouse must remain the same as the original Stock OUT transaction."
      );

      return;
    }

    if (!form.purpose.trim()) {
      setError("Please enter the purpose of Stock Out.");
      return;
    }

    if (items.length === 0) {
      setError("Please add at least one product.");
      return;
    }

    for (const item of items) {
      if (!item.category) {
        setError("Please select a main category in every product row.");
        return;
      }

      const subcategories = getSubcategories(item.category);

      if (
        subcategories.length > 0 &&
        !item.subcategory
      ) {
        setError("Please select a subcategory in every product row.");
        return;
      }

      if (!item.product) {
        setError("Please select a product in every row.");
        return;
      }

      const quantity = Number(item.quantity);

      if (
        !Number.isFinite(quantity) ||
        quantity <= 0
      ) {
        setError(
          "Product quantity must be greater than zero."
        );

        return;
      }

      const available = getAvailableStock(item.product);

      if (quantity > available) {
        const product = getProduct(item.product);

        setError(
          `Insufficient stock for ${
            product?.name || "selected product"
          }. Available quantity: ${formatNumber(available)}.`
        );

        return;
      }
    }

    if (
      form.receiverPhone &&
      !/^[0-9+\-\s()]{7,20}$/.test(form.receiverPhone)
    ) {
      setError("Please enter a valid receiver phone number.");
      return;
    }

    if (
      correctionOf &&
      !window.confirm(
        `Post this corrected Stock OUT transaction for ${
          originalTransaction?.transactionNumber || "the original transaction"
        }? This will create a new permanent transaction linked to the reversed original.`
      )
    ) {
      return;
    }

    try {
      setSaving(true);

      const payload = {
        ...form,

        // Category and subcategory are selection fields.
        // Only product and stock quantity are sent to the API.

        items: items.map((item) => ({
          product: item.product,
          quantity: Number(item.quantity),
          remarks: item.remarks,
        })),
      };

      if (correctionOf) {
        payload.correctionOf = correctionOf;
      }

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
          result.message || "Stock Out failed."
        );
      }

      setTransactionNumber(
        result.transaction?.transactionNumber || ""
      );

      setSuccess(
        correctionOf
          ? `Correction successfully posted. Original transaction: ${
              originalTransaction?.transactionNumber || ""
            }.`
          : result.message || "Stock Out successfully posted."
      );

      if (correctionOf) {
        setOriginalTransaction((previous) =>
          previous
            ? {
                ...previous,
                correctedByTransaction:
                  result.transaction?._id || true,
              }
            : previous
        );
      }

      setItems([{ ...emptyItem }]);

      setForm((previous) => ({
        ...previous,

        client: "",
        project: "",
        referenceNumber: "",

        receiverName: "",
        receiverPhone: "",
        issuedTo: "",

        destinationAddress: "",
        deliveryNotes: "",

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
      <div className="stock-out-loading">
        Loading Stock Out...
      </div>
    );
  }

  // ======================================================
  // PAGE
  // ======================================================

  return (
    <div className="stock-out-page">

      {/* PAGE HEADING */}

      <div className="stock-out-heading">
        <div>
          <div className="stock-out-breadcrumb">
            Inventory / Stock Out
          </div>

          <h1>
            {correctionOf
              ? "Correct Stock Out"
              : "Stock Out"}
          </h1>

          <p>
            {correctionOf
              ? "Create a corrected issue transaction while preserving the original audit history."
              : "Record products issued from your warehouse, including the destination and person receiving them."}
          </p>
        </div>

        <div className="stock-out-heading-icon">
          <FaBoxOpen />
        </div>
      </div>

      {/* CORRECTION MODE */}

      {correctionOf && (
        <div
          className="stock-out-alert"
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "12px",
            marginBottom: "20px",
          }}
        >
          <FaUndo
            style={{
              marginTop: "4px",
              flexShrink: 0,
            }}
          />

          <div>
            <strong>Correction Mode</strong>

            <p style={{ margin: "6px 0 0" }}>
              {originalTransaction
                ? `You are correcting reversed transaction ${
                    originalTransaction.transactionNumber || ""
                  }. The original transaction will remain in the audit history.`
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

      {/* ERROR */}

      {error && (
        <div className="stock-out-alert error">
          {error}
        </div>
      )}

      {/* SUCCESS */}

      {success && (
        <div className="stock-out-alert success">
          <FaCheckCircle />

          <div>
            <strong>{success}</strong>

            {transactionNumber && (
              <span>
                Transaction No: {transactionNumber}
              </span>
            )}
          </div>
        </div>
      )}

      {/* CORRECTION LOADING */}

      {loadingCorrection && (
        <div className="stock-out-alert">
          <FaExclamationTriangle />
          Loading original transaction details...
        </div>
      )}

      <form onSubmit={handleSubmit}>

        {/* ============================================ */}
        {/* ISSUE DETAILS */}
        {/* ============================================ */}

        <section className="stock-out-panel">
          <div className="stock-out-section-heading">
            <div className="stock-out-section-icon">
              <FaWarehouse />
            </div>

            <div>
              <h3>Issue Details</h3>

              <p>
                Enter the Stock Out transaction information.
              </p>
            </div>
          </div>

          <div className="stock-out-form-grid">

            <div className="stock-out-field">
              <label>
                Warehouse <span>*</span>
              </label>

              <select
                value={form.warehouse}
                onChange={(event) =>
                  updateForm(
                    "warehouse",
                    event.target.value
                  )
                }
                required
                disabled={Boolean(correctionOf)}
              >
                <option value="">
                  Select Warehouse
                </option>

                {data.warehouses.map((warehouse) => (
                  <option
                    key={warehouse._id}
                    value={warehouse._id}
                  >
                    {warehouse.name}
                    {warehouse.isDefault
                      ? " (Default)"
                      : ""}
                  </option>
                ))}
              </select>

              {correctionOf && (
                <small>
                  Warehouse is locked to the original transaction.
                </small>
              )}
            </div>

            <div className="stock-out-field">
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

            <div className="stock-out-field">
              <label>Customer / Client</label>

              <select
                value={form.client}
                onChange={(event) =>
                  updateForm(
                    "client",
                    event.target.value
                  )
                }
              >
                <option value="">
                  Select Client (Optional)
                </option>

                {data.clients.map((client) => (
                  <option
                    key={client._id}
                    value={client._id}
                  >
                    {client.companyName || client.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="stock-out-field">
              <label>Project / Job Site</label>

              <select
                value={form.project}
                onChange={(event) =>
                  updateForm(
                    "project",
                    event.target.value
                  )
                }
              >
                <option value="">
                  Select Project (Optional)
                </option>

                {data.projects.map((project) => (
                  <option
                    key={project._id}
                    value={project._id}
                  >
                    {project.name ||
                      project.projectName ||
                      "Project"}
                  </option>
                ))}
              </select>
            </div>

            <div className="stock-out-field">
              <label>Reference Number</label>

              <input
                type="text"
                placeholder="e.g. PC-ISSUE-001"
                value={form.referenceNumber}
                onChange={(event) =>
                  updateForm(
                    "referenceNumber",
                    event.target.value
                  )
                }
              />
            </div>

            <div className="stock-out-field">
              <label>
                Purpose <span>*</span>
              </label>

              <select
                value={form.purpose}
                onChange={(event) =>
                  updateForm(
                    "purpose",
                    event.target.value
                  )
                }
                required
              >
                <option value="PROJECT SUPPLY">
                  Project Supply
                </option>

                <option value="CUSTOMER SALE">
                  Customer Sale
                </option>

                <option value="SITE INSTALLATION">
                  Site Installation
                </option>

                <option value="MAINTENANCE WORK">
                  Maintenance Work
                </option>

                <option value="INTERNAL USE">
                  Internal Use
                </option>

                <option value="SAMPLE / DEMO">
                  Sample / Demo
                </option>

                <option value="RETURN TO VENDOR">
                  Return to Vendor
                </option>

                <option value="OTHER">
                  Other
                </option>
              </select>
            </div>

          </div>
        </section>

        {/* ============================================ */}
        {/* RECEIVER AND DESTINATION */}
        {/* ============================================ */}

        <section className="stock-out-panel">
          <div className="stock-out-section-heading">
            <div className="stock-out-section-icon">
              <FaUser />
            </div>

            <div>
              <h3>Receiver & Destination Details</h3>

              <p>
                Record exactly who receives the products and where
                they are being delivered.
              </p>
            </div>
          </div>

          <div className="stock-out-form-grid">

            <div className="stock-out-field">
              <label>Receiver Name</label>

              <input
                type="text"
                placeholder="Person receiving the products"
                value={form.receiverName}
                onChange={(event) =>
                  updateForm(
                    "receiverName",
                    event.target.value
                  )
                }
              />
            </div>

            <div className="stock-out-field">
              <label>Receiver Phone / WhatsApp</label>

              <input
                type="tel"
                placeholder="e.g. 03001234567"
                value={form.receiverPhone}
                onChange={(event) =>
                  updateForm(
                    "receiverPhone",
                    event.target.value
                  )
                }
              />
            </div>

            <div className="stock-out-field">
              <label>
                Issued To / Department / Company
              </label>

              <input
                type="text"
                placeholder="e.g. Site Supervisor / Maintenance Team"
                value={form.issuedTo}
                onChange={(event) =>
                  updateForm(
                    "issuedTo",
                    event.target.value
                  )
                }
              />
            </div>

            <div className="stock-out-field">
              <label>
                Delivery / Dispatch Reference
              </label>

              <input
                type="text"
                placeholder="Delivery challan or dispatch reference"
                value={form.deliveryNotes}
                onChange={(event) =>
                  updateForm(
                    "deliveryNotes",
                    event.target.value
                  )
                }
              />
            </div>

            <div className="stock-out-field full">
              <label>
                <FaMapMarkerAlt /> Destination Address / Site
              </label>

              <textarea
                rows="3"
                placeholder="Enter complete delivery address, site name, area and city..."
                value={form.destinationAddress}
                onChange={(event) =>
                  updateForm(
                    "destinationAddress",
                    event.target.value
                  )
                }
              />
            </div>

            <div className="stock-out-field full">
              <label>Additional Remarks</label>

              <textarea
                rows="3"
                placeholder="Enter any additional issue or delivery information..."
                value={form.remarks}
                onChange={(event) =>
                  updateForm(
                    "remarks",
                    event.target.value
                  )
                }
              />
            </div>

          </div>
        </section>

        {/* ============================================ */}
        {/* PRODUCTS */}
        {/* ============================================ */}

        <section className="stock-out-panel">

          <div className="stock-out-products-heading">

            <div className="stock-out-section-heading">
              <div className="stock-out-section-icon">
                <FaClipboardList />
              </div>

              <div>
                <h3>Products to Issue</h3>

                <p>
                  Select category, subcategory and product,
                  then enter the issue quantity.
                </p>
              </div>
            </div>

            <button
              type="button"
              className="stock-out-add-button"
              onClick={addItem}
            >
              <FaPlus />
              Add Product
            </button>

          </div>

          <div className="stock-out-table-wrapper">

            <table className="stock-out-table">

              <thead>
                <tr>
                  <th>Main Category</th>
                  <th>Subcategory</th>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Available</th>
                  <th>Issue Qty</th>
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

                      {/* MAIN CATEGORY */}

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

                      {/* SUBCATEGORY */}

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

                      {/* PRODUCT */}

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
                          <small className="stock-out-product-meta">
                            {product.category?.name || ""}

                            {product.brand?.name
                              ? ` · ${product.brand.name}`
                              : ""}
                          </small>
                        )}
                      </td>

                      {/* SKU */}

                      <td>
                        <strong>
                          {product?.sku || "-"}
                        </strong>
                      </td>

                      {/* AVAILABLE STOCK */}

                      <td>
                        <span
                          className={
                            available > 0
                              ? "stock-out-available"
                              : "stock-out-unavailable"
                          }
                        >
                          {formatNumber(available)}
                        </span>
                      </td>

                      {/* ISSUE QUANTITY */}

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
                      </td>

                      {/* REMARKS */}

                      <td>
                        <input
                          type="text"
                          placeholder="Optional item remarks"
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

                      {/* DELETE */}

                      <td>
                        <button
                          type="button"
                          className="stock-out-delete-button"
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

          {/* SUMMARY */}

          <div className="stock-out-summary">

            <div>
              <span>Total Products</span>
              <strong>{items.length}</strong>
            </div>

            <div>
              <span>Total Quantity Issued</span>
              <strong>
                {formatNumber(totalQuantity)}
              </strong>
            </div>

          </div>

        </section>

        {/* ============================================ */}
        {/* SUBMIT */}
        {/* ============================================ */}

        <div className="stock-out-submit-area">

          <div>
            <span>Stock Movement</span>

            <strong>
              {correctionOf
                ? "Corrected Warehouse Issue"
                : "Warehouse Issue"}
            </strong>
          </div>

          <button
            type="submit"
            disabled={
              saving ||
              loadingCorrection ||
              (correctionOf && !originalTransaction) ||
              (correctionOf &&
                Boolean(
                  originalTransaction?.correctedByTransaction
                )) ||
              data.products.length === 0
            }
          >
            {saving
              ? "Processing..."
              : correctionOf
                ? "Post Corrected Stock Out"
                : "Post Stock Out"}
          </button>

        </div>

        {correctionOf && (
          <p className="stock-out-correction-note">
            This creates a new transaction linked to the reversed
            original. The original record is never edited or deleted.
          </p>
        )}

      </form>
    </div>
  );
}