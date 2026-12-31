"use client";

import { useEffect, useMemo, useState } from "react";

import {
  FaSearch,
  FaFilePdf,
  FaEye,
  FaTimes,
  FaArrowDown,
  FaArrowUp,
  FaBox,
  FaFilter,
  FaPrint,
  FaHistory,
  FaMapMarkerAlt,
  FaUser,
  FaWarehouse,
  FaUndo,
  FaSpinner,
  FaExchangeAlt,
} from "react-icons/fa";

import "./stock-history.css";

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const quantity = (value) =>
  Number(value || 0).toLocaleString("en-PK", {
    maximumFractionDigits: 3,
  });

const formatDate = (date) => {
  if (!date) return "-";

  return new Date(date).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const transactionLabel = (type) => {
  const labels = {
    STOCK_IN: "Stock Received",
    STOCK_OUT: "Stock Issued",
    ADJUSTMENT: "Adjustment",
    RETURN: "Stock Return",
    REVERSAL: "Stock Reversal",
    WAREHOUSE_TRANSFER: "Warehouse Transfer",
  };

  return labels[type] || type || "-";
};

const getId = (value) => {
  if (!value) return "";

  if (typeof value === "object") {
    return String(value._id || value.id || "");
  }

  return String(value);
};

const getWarehouseName = (value) => {
  if (!value) return "-";

  if (typeof value === "object") {
    return value.name || value.code || "-";
  }

  return String(value);
};

const getSupplierName = (transaction) =>
  transaction.vendorName ||
  transaction.vendor?.companyName ||
  transaction.vendor?.name ||
  "-";

const getClientName = (transaction) =>
  transaction.clientName ||
  transaction.client?.companyName ||
  transaction.client?.name ||
  "-";

const getProjectName = (transaction) =>
  transaction.projectName ||
  transaction.project?.projectName ||
  transaction.project?.name ||
  transaction.project?.siteName ||
  "-";

const getReceiverName = (transaction) =>
  transaction.receiverName || "-";

const getReceiverPhone = (transaction) =>
  transaction.receiverPhone || "-";

const getSiteAddress = (transaction) =>
  transaction.destinationAddress ||
  transaction.siteAddress ||
  transaction.project?.address ||
  "-";

const getTransactionParty = (transaction) => {
  if (transaction.transactionType === "STOCK_IN") {
    return getSupplierName(transaction);
  }

  return getClientName(transaction) !== "-"
    ? getClientName(transaction)
    : getProjectName(transaction) !== "-"
      ? getProjectName(transaction)
      : transaction.issuedTo || "-";
};

const getTransactionSortValues = (transaction) => {
  const transactionDate = new Date(
    transaction.transactionDate || 0
  ).getTime();

  const createdAt = new Date(transaction.createdAt || 0).getTime();

  return {
    transactionDate: Number.isFinite(transactionDate)
      ? transactionDate
      : 0,
    createdAt: Number.isFinite(createdAt) ? createdAt : 0,
    id: String(transaction._id || ""),
  };
};

const getProductName = (item) =>
  item.productName ||
  item.name ||
  item.product?.name ||
  "-";

const getProductBrand = (item) =>
  item.brandName ||
  item.brand?.name ||
  (typeof item.brand === "string" ? item.brand : "") ||
  "-";

const getProductSeries = (item) =>
  item.seriesName ||
  item.series?.name ||
  (typeof item.series === "string" ? item.series : "") ||
  "-";

const getProductCategory = (item) =>
  item?.categoryName ||
  item?.category?.name ||
  (typeof item?.category === "string" ? item.category : "") ||
  "-";

const getProductUnit = (item) =>
  item.unit || item.product?.unit || "PCS";

const getProductStock = (item) =>
  Number(item.currentStock ?? item.stock ?? 0);

const isTransfer = (transaction) =>
  transaction?.transactionType === "WAREHOUSE_TRANSFER";

const isTransferReversal = (transaction) =>
  transaction?.transactionType === "REVERSAL" &&
  transaction?.reversalOf?.transactionType === "WAREHOUSE_TRANSFER";

const canReverseTransaction = (transaction) =>
  transaction.status === "POSTED" &&
  ["STOCK_IN", "STOCK_OUT", "WAREHOUSE_TRANSFER"].includes(
    transaction.transactionType
  );

const getSourceWarehouse = (transaction) =>
  transaction?.sourceWarehouseName ||
  transaction?.warehouse?.name ||
  "-";

const getDestinationWarehouse = (transaction) =>
  transaction?.destinationWarehouseName ||
  transaction?.destinationWarehouse?.name ||
  "-";

const getTransferReference = (transaction) =>
  transaction?.transferReference ||
  transaction?.reversalOf?.transferReference ||
  transaction?.referenceNumber ||
  "-";

function MovementBadge({ row }) {
  const transferOut = Number(row.transferOut || 0);
  const transferIn = Number(row.transferIn || 0);

  const purpose = String(row.purpose || "").trim();

  let movementLabel = transactionLabel(row.transactionType);
  let movementBackground = "#eef2f6";
  let movementColor = "#344054";

  if (transferOut > 0) {
    movementLabel = "Transfer Out";
    movementBackground = "#fff0e5";
    movementColor = "#b54708";
  } else if (transferIn > 0) {
    movementLabel = "Transfer In";
    movementBackground = "#e6f7ff";
    movementColor = "#087eaa";
  } else if (row.transactionType === "STOCK_IN") {
    movementBackground = "#e8f7ed";
    movementColor = "#16803c";
  } else if (row.transactionType === "STOCK_OUT") {
    movementBackground = "#fff0f0";
    movementColor = "#c62828";
  } else if (row.transactionType === "RETURN") {
    movementBackground = "#f0eaff";
    movementColor = "#6941c6";
  } else if (row.transactionType === "REVERSAL") {
    movementBackground = "#fff4db";
    movementColor = "#946200";
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        gap: "6px",
      }}
    >
      <span
        className="history-type-badge"
        style={{
          background: movementBackground,
          color: movementColor,
          fontWeight: 700,
        }}
      >
        {movementLabel}
      </span>

      <span
        style={{
          display: "inline-block",
          padding: "5px 9px",
          borderRadius: "6px",
          background: purpose ? "#f0f4ff" : "#f2f4f7",
          color: purpose ? "#3538a8" : "#667085",
          fontSize: "11px",
          fontWeight: 700,
          border: "1px solid #d9ddf5",
          maxWidth: "220px",
          whiteSpace: "normal",
        }}
      >
        PURPOSE: {purpose || "Not specified"}
      </span>
    </div>
  );
}
// --------------------------------------------------
// MAIN PAGE
// --------------------------------------------------

export default function StockHistoryPage() {
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [documentMode, setDocumentMode] = useState("");
  const [activeTab, setActiveTab] = useState("transactions");

  const [data, setData] = useState({
    transactions: [],
    ledger: [],
    productSummary: [],
    categorySummary: [],
    productStockSummary: [],
    recentReceived: [],
    categories: [],
    warehouses: [],
    products: [],
    summary: {},
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [product, setProduct] = useState("");
  const [warehouse, setWarehouse] = useState("");
  const [type, setType] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [historyProduct, setHistoryProduct] = useState("");
  const [historySearch, setHistorySearch] = useState("");
  const [historyPage, setHistoryPage] = useState(1);
  const [historyPageSize, setHistoryPageSize] = useState(25);

  const [reversalTransaction, setReversalTransaction] = useState(null);
  const [reversalReason, setReversalReason] = useState("");
  const [reversing, setReversing] = useState(false);

  // --------------------------------------------------
  // LOAD HISTORY
  // --------------------------------------------------

  async function loadHistory(overrides = {}) {
    try {
      setLoading(true);
      setError("");

      const filters = {
        search,
        category,
        product,
        warehouse,
        type,
        dateFrom,
        dateTo,
        ...overrides,
      };

      const params = new URLSearchParams();

      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.set(key, value);
      });

      const response = await fetch(
        `/api/inventory/stock-history?${params.toString()}`,
        { cache: "no-store" }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load stock history."
        );
      }

      setData({
        transactions: result.transactions || [],
        ledger: result.ledger || [],
        productSummary: result.productSummary || [],
        categorySummary: result.categorySummary || [],
        productStockSummary: result.productStockSummary || [],
        recentReceived: result.recentReceived || [],
        categories: result.categories || [],
        warehouses: result.warehouses || [],
        products: result.products || [],
        summary: result.summary || {},
      });
    } catch (err) {
      setError(err.message || "Unable to load stock history.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --------------------------------------------------
  // REVERSAL
  // --------------------------------------------------

  function openReversalModal(transaction) {
    setError("");
    setSuccess("");
    setReversalReason("");
    setReversalTransaction(transaction);
  }

  function closeReversalModal() {
    if (reversing) return;

    setReversalTransaction(null);
    setReversalReason("");
  }

  async function submitReversal() {
    if (!reversalTransaction?._id) {
      setError("Please select a valid transaction.");
      return;
    }

    const reason = reversalReason.trim();

    if (reason.length < 5) {
      setError("Please enter a reversal reason of at least 5 characters.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to reverse this transaction? This will create a permanent reversal record and update stock balances."
    );

    if (!confirmed) return;

    try {
      setReversing(true);
      setError("");
      setSuccess("");

      const response = await fetch(
        "/api/inventory/transaction-reversal",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            transactionId: reversalTransaction._id,
            reason,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to reverse this transaction."
        );
      }

      setReversalTransaction(null);
      setReversalReason("");

      setSuccess(
        result.reversalTransactionNumber
          ? `Transaction reversed successfully. Reversal reference: ${result.reversalTransactionNumber}`
          : "Transaction reversed successfully."
      );

      await loadHistory();
    } catch (err) {
      setError(err.message || "Unable to reverse this transaction.");
    } finally {
      setReversing(false);
    }
  }

  // --------------------------------------------------
  // FILTERED PRODUCTS
  // --------------------------------------------------

  const filteredProducts = useMemo(() => {
    if (!category) return data.products;

    return data.products.filter((item) => {
      const itemCategory = getId(
        item.categoryId || item.category
      );

      return itemCategory === category;
    });
  }, [category, data.products]);

  // --------------------------------------------------
  // SORT TRANSACTIONS
  // --------------------------------------------------

  const sortedTransactions = useMemo(() => {
    return [...data.transactions].sort((a, b) => {
      const dateA = getTransactionSortValues(a);
      const dateB = getTransactionSortValues(b);

      if (dateB.transactionDate !== dateA.transactionDate) {
        return dateB.transactionDate - dateA.transactionDate;
      }

      if (dateB.createdAt !== dateA.createdAt) {
        return dateB.createdAt - dateA.createdAt;
      }

      return dateB.id.localeCompare(dateA.id);
    });
  }, [data.transactions]);

  // --------------------------------------------------
  // SUMMARY TOTALS
  // --------------------------------------------------

  const totalProducts = Number(
    data.summary?.totalProducts ??
    data.productStockSummary.length
  );

  const totalCurrentStock = data.productStockSummary.reduce(
    (sum, item) => sum + getProductStock(item),
    0
  );

  const totalReceived = data.productStockSummary.reduce(
    (sum, item) => sum + Number(item.totalReceived || 0),
    0
  );

  const calculatedNetIssued = data.productStockSummary.reduce(
    (sum, item) =>
      sum +
      Math.max(
        0,
        Number(item.totalIssued || 0) -
        Number(item.totalReversalIn || 0)
      ),
    0
  );

  const totalIssued =
    data.summary.totalStockOut !== undefined &&
      data.summary.totalStockOut !== null
      ? Number(data.summary.totalStockOut || 0)
      : calculatedNetIssued;
  const totalReversalIn = data.productStockSummary.reduce(
    (sum, item) => sum + Number(item.totalReversalIn || 0),
    0
  );
  const totalAdjustmentIn = data.productStockSummary.reduce(
    (sum, item) => sum + Number(item.totalAdjustmentIn || 0),
    0
  );

  const totalAdjustmentOut = data.productStockSummary.reduce(
    (sum, item) => sum + Number(item.totalAdjustmentOut || 0),
    0
  );
  const totalReversalOut = data.productStockSummary.reduce(
    (sum, item) => sum + Number(item.totalReversalOut || 0),
    0
  );

  // --------------------------------------------------
  // RUNNING BALANCE
  // --------------------------------------------------

  function getProductRunningBalance(transaction, item) {
    const transactionId = getId(transaction._id);
    const productId = getId(item.product?._id || item.productId);

    if (!transactionId || !productId) return null;

    const matchingRows = data.ledger.filter(
      (row) =>
        getId(row.transactionId) === transactionId &&
        getId(row.productId) === productId
    );

    if (!matchingRows.length) return null;

    // Warehouse transfer: use the destination warehouse ledger row.
    if (
      transaction.transactionType === "WAREHOUSE_TRANSFER" ||
      (
        transaction.transactionType === "REVERSAL" &&
        transaction.reversalOf?.transactionType === "WAREHOUSE_TRANSFER"
      )
    ) {
      const destinationWarehouseId = getId(
        transaction.transactionType === "REVERSAL"
          ? transaction.reversalOf?.destinationWarehouse
          : transaction.destinationWarehouse
      );

      return (
        matchingRows.find(
          (row) => getId(row.warehouseId) === destinationWarehouseId
        ) || matchingRows[matchingRows.length - 1]
      );
    }

    return matchingRows[0];
  }

  function isCurrentProductBalance(transaction, item, ledgerRow) {
    if (!ledgerRow) return false;

    const productId = getId(item.product?._id || item.productId);

    const warehouseId = getId(
      transaction.warehouse?._id || transaction.warehouseId
    );

    const latestRow = data.ledger
      .filter(
        (row) =>
          getId(row.productId) === productId &&
          getId(row.warehouseId) === warehouseId
      )
      .sort(
        (a, b) =>
          new Date(b.transactionDate) - new Date(a.transactionDate)
      )[0];

    if (!latestRow) return false;

    return (
      getId(latestRow.transactionId) === getId(transaction._id)
    );
  }

  // --------------------------------------------------
  // CLEAR FILTERS
  // --------------------------------------------------

  async function clearFilters() {
    setSearch("");
    setCategory("");
    setProduct("");
    setWarehouse("");
    setType("");
    setDateFrom("");
    setDateTo("");

    await loadHistory({
      search: "",
      category: "",
      product: "",
      warehouse: "",
      type: "",
      dateFrom: "",
      dateTo: "",
    });
  }

  const selectedCategoryName = useMemo(() => {
    if (!category) return "All Categories";

    return (
      data.categories.find(
        (item) => getId(item._id) === category
      )?.name || "Selected Category"
    );
  }, [category, data.categories]);

  const selectedProductName = useMemo(() => {
    if (!product) return "All Products";

    return (
      data.products.find(
        (item) => getId(item._id) === product
      )?.name || "Selected Product"
    );
  }, [product, data.products]);

  // --------------------------------------------------
  // PRODUCT HISTORY
  // --------------------------------------------------

  const productHistoryRows = useMemo(() => {
    if (!historyProduct) return [];

    const searchText = historySearch.trim().toLowerCase();

    return data.ledger
      .filter((row) => getId(row.productId) === historyProduct)
      .filter((row) => {
        if (!searchText) return true;

        const searchable = [
          row.transactionNumber,
          row.referenceNumber,
          row.transferReference,
          row.transactionType,
          row.warehouse,
          row.sourceWarehouseName,
          row.destinationWarehouseName,
          row.vendorName,
          row.clientName,
          row.projectName,
          row.receiverName,
          row.issuedTo,
          row.destinationAddress,
          row.itemRemarks,
          row.transactionRemarks,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return searchable.includes(searchText);
      })
      .sort(
        (a, b) =>
          new Date(a.transactionDate) - new Date(b.transactionDate)
      );
  }, [data.ledger, historyProduct, historySearch]);

  const productHistorySummary = useMemo(() => {
    const allRows = data.ledger
      .filter((row) => getId(row.productId) === historyProduct)
      .sort(
        (a, b) =>
          new Date(a.transactionDate) - new Date(b.transactionDate)
      );

    const received = allRows.reduce(
      (sum, row) => sum + Number(row.received || 0),
      0
    );

    const issued = allRows.reduce(
      (sum, row) => sum + Number(row.issued || 0),
      0
    );

    const transferIn = allRows.reduce(
      (sum, row) => sum + Number(row.transferIn || 0),
      0
    );

    const transferOut = allRows.reduce(
      (sum, row) => sum + Number(row.transferOut || 0),
      0
    );

    const reversalIn = allRows.reduce(
      (sum, row) => sum + Number(row.reversalIn || 0),
      0
    );

    const reversalOut = allRows.reduce(
      (sum, row) => sum + Number(row.reversalOut || 0),
      0
    );

    const firstRow = allRows[0];
    const lastRow = allRows[allRows.length - 1];

    const openingBalance = firstRow
      ? Number(firstRow.balance || 0) -
      Number(firstRow.received || 0) -
      Number(firstRow.transferIn || 0) -
      Number(firstRow.reversalIn || 0) +
      Number(firstRow.issued || 0) +
      Number(firstRow.transferOut || 0) +
      Number(firstRow.reversalOut || 0)
      : 0;

    return {
      openingBalance,
      totalReceived: received,
      totalIssued: issued,
      transferIn,
      transferOut,
      reversalIn,
      reversalOut,
      netIssued: Math.max(0, issued - reversalIn),
      currentBalance: lastRow ? Number(lastRow.balance || 0) : 0,
      totalMovements: allRows.length,
    };
  }, [data.ledger, historyProduct]);

  const productHistoryPages = Math.max(
    1,
    Math.ceil(productHistoryRows.length / historyPageSize)
  );

  const paginatedProductHistory = productHistoryRows.slice(
    (historyPage - 1) * historyPageSize,
    historyPage * historyPageSize
  );

  const selectedHistoryProduct = data.products.find(
    (item) => getId(item._id) === historyProduct
  );

  function openProductHistoryTransaction(transactionId) {
    const transaction = data.transactions.find(
      (item) => getId(item._id) === getId(transactionId)
    );

    if (transaction) {
      setSelectedTransaction(transaction);
    } else {
      setError("The original transaction details could not be found.");
    }
  }

  // --------------------------------------------------
  // PRINT HANDLING
  // --------------------------------------------------

  function startPrint(mode, transaction = null) {
    if (transaction) {
      setSelectedTransaction(transaction);
    }

    setDocumentMode(mode);

    setTimeout(() => {
      window.print();
    }, 500);
  }

  useEffect(() => {
    function handleAfterPrint() {
      setDocumentMode("");
    }

    window.addEventListener("afterprint", handleAfterPrint);

    return () => {
      window.removeEventListener("afterprint", handleAfterPrint);
    };
  }, []);

  function printTransaction(transaction) {
    startPrint("transaction", transaction);
  }

  function printCategoryStatement() {
    startPrint("category");
  }

  function openDetails(transaction) {
    setSelectedTransaction(transaction);
  }

  // --------------------------------------------------
  // CATEGORY SUMMARY
  // --------------------------------------------------

  function renderCategorySummary() {
    return (
      <div className="history-table-card">
        <div className="history-table-heading">
          <div>
            <h3>Category-Wise Stock Summary</h3>
            <p>
              Total products, received quantities, issued quantities
              and current stock for each category.
            </p>
          </div>

          <button
            type="button"
            className="history-small-print"
            onClick={printCategoryStatement}
          >
            <FaPrint /> Print Statement
          </button>
        </div>

        <div className="history-table-wrapper">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Category</th>
                <th>Total Products</th>
                <th>Total Received</th>
                <th>Total Issued</th>
                <th>Reversal In</th>
                <th>Reversal Out</th>
                <th>Adjustment Increased</th>
                <th>Adjustment Decreased</th>
                <th>Current Stock</th>
              </tr>
            </thead>

            <tbody>
              {data.categorySummary.length === 0 ? (
                <tr>
                  <td colSpan="10" className="history-empty">
                    No category summary available.
                  </td>
                </tr>
              ) : (
                data.categorySummary.map((item, index) => (
                  <tr key={item.categoryId || item._id || index}>
                    <td>{index + 1}</td>
                    <td>
                      <strong>
                        {item.categoryName ||
                          item.name ||
                          item.category ||
                          "-"}
                      </strong>
                    </td>
                    <td>
                      <strong>{quantity(item.totalProducts)}</strong>
                    </td>
                    <td className="history-positive">
                      {quantity(item.totalReceived)}
                    </td>
                    <td className="history-negative">
                      {quantity(item.totalIssued)}
                    </td>
                    <td className="history-positive">
                      {quantity(item.totalReversalIn)}
                    </td>
                    <td className="history-negative">
                      {quantity(item.totalReversalOut)}
                    </td>
                    <td className="history-positive">
                      {quantity(item.totalAdjustmentIn)}
                    </td>
                    <td className="history-negative">
                      {quantity(item.totalAdjustmentOut)}
                    </td>
                    <td>
                      <strong className="history-latest-balance">
                        {quantity(item.currentStock)}
                      </strong>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // --------------------------------------------------
  // PRODUCT SUMMARY
  // --------------------------------------------------

  function renderProductSummary() {
    return (
      <div className="history-table-card">
        <div className="history-table-heading">
          <div>
            <h3>Product-Wise Stock Summary</h3>
            <p>
              Individual product quantities, including brand, series,
              category and actual current stock.
            </p>
          </div>

          <button
            type="button"
            className="history-small-print"
            onClick={printCategoryStatement}
          >
            <FaPrint /> Print Statement
          </button>
        </div>

        <div className="history-summary-grid">
          <div className="history-summary-card">
            <div className="history-summary-icon purple">
              <FaBox />
            </div>
            <div>
              <span>Total Products</span>
              <strong>{data.productStockSummary.length}</strong>
            </div>
          </div>

          <div className="history-summary-card">
            <div className="history-summary-icon green">
              <FaArrowDown />
            </div>
            <div>
              <span>Total Received</span>
              <strong>{quantity(totalReceived)}</strong>
            </div>
          </div>

          <div className="history-summary-card">
            <div className="history-summary-icon orange">
              <FaArrowUp />
            </div>
            <div>
              <span>Total Issued</span>
              <strong>{quantity(data.summary.totalStockOut)}</strong>
            </div>
          </div>

          <div className="history-summary-card">
            <div className="history-summary-icon blue">
              <FaWarehouse />
            </div>
            <div>
              <span>Current Stock</span>
              <strong>{quantity(totalCurrentStock)}</strong>
            </div>
          </div>
        </div>

        <div className="history-table-wrapper">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Product</th>
                <th>SKU</th>
                <th>Brand</th>
                <th>Series</th>
                <th>Category</th>
                <th>Total Received</th>
                <th>Total Issued</th>
                <th>Reversal In</th>
                <th>Reversal Out</th>
                <th>Adjustment Increased</th>
                <th>Adjustment Decreased</th>
                <th>Current Stock</th>
              </tr>
            </thead>

            <tbody>
              {data.productStockSummary.length === 0 ? (
                <tr>
                  <td colSpan="13" className="history-empty">
                    No product stock records found.
                  </td>
                </tr>
              ) : (
                data.productStockSummary.map((item, index) => (
                  <tr key={item.productId || item._id || index}>
                    <td>{index + 1}</td>
                    <td>
                      <strong>{getProductName(item)}</strong>
                    </td>
                    <td>{item.sku || item.product?.sku || "-"}</td>
                    <td>{getProductBrand(item)}</td>
                    <td>{getProductSeries(item)}</td>
                    <td>{getProductCategory(item)}</td>
                    <td className="history-positive">
                      {quantity(item.totalReceived)} {getProductUnit(item)}
                    </td>
                    <td className="history-negative">
                      {quantity(item.totalIssued)} {getProductUnit(item)}
                    </td>
                    <td className="history-positive">
                      {quantity(item.totalReversalIn)} {getProductUnit(item)}
                    </td>
                    <td className="history-negative">
                      {quantity(item.totalReversalOut)} {getProductUnit(item)}
                    </td>
                    <td className="history-positive">
                      {quantity(item.totalAdjustmentIn)} {getProductUnit(item)}
                    </td>
                    <td className="history-negative">
                      {quantity(item.totalAdjustmentOut)} {getProductUnit(item)}
                    </td>
                    <td>
                      <strong className="history-latest-balance">
                        {quantity(getProductStock(item))} {getProductUnit(item)}
                      </strong>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // --------------------------------------------------
  // PAGE
  // --------------------------------------------------

  return (
    <div className="stock-history-page">
      <div className="stock-history-heading">
        <div>
          <div className="stock-history-breadcrumb">
            Inventory <span>/</span> Stock Management <span>/</span> History
          </div>

          <h1>Stock Transaction History</h1>

          <p>
            Complete inventory ledger for received, issued and transferred products.
          </p>
        </div>

        <div className="stock-history-heading-actions">
          <button
            type="button"
            className="history-print-button"
            onClick={printCategoryStatement}
          >
            <FaFilePdf />
            Stock Statement PDF
          </button>

          <button
            type="button"
            className="history-refresh-button"
            onClick={() => loadHistory()}
          >
            <FaHistory />
            Refresh
          </button>
        </div>
      </div>

      {/* SUMMARY CARDS */}

     <div className="history-summary-grid">
  {/* TOTAL TRANSACTIONS */}
  <div className="history-summary-card">
    <div className="history-summary-icon blue">
      <FaHistory />
    </div>
    <div>
      <span>Total Transactions</span>
      <strong>{data.summary.totalMovements || 0}</strong>
    </div>
  </div>

  {/* STOCK IN + ADJUSTMENT INCREASE */}
  <div className="history-summary-card">
    <div className="history-summary-icon green">
      <FaArrowDown />
    </div>

    <div
      style={{
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
        gap: "12px",
        flex: 1,
        minWidth: 0,
        alignItems: "center",
      }}
    >
      <div style={{ minWidth: 0 }}>
        <span>Total Quantity Received</span>
        <strong>{quantity(data.summary.totalStockIn)}</strong>
      </div>

      <div style={{ minWidth: 0 }}>
        <span>Adjustment Increased</span>
        <strong>{quantity(totalAdjustmentIn)}</strong>
      </div>
    </div>
  </div>

  {/* STOCK OUT + ADJUSTMENT DECREASE */}
  <div className="history-summary-card">
    <div className="history-summary-icon orange">
      <FaArrowUp />
    </div>

    <div
      style={{
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
        gap: "12px",
        flex: 1,
        minWidth: 0,
        alignItems: "center",
      }}
    >
      <div style={{ minWidth: 0 }}>
        <span>Total Quantity Issued</span>
        <strong>{quantity(totalIssued)}</strong>
      </div>

      <div style={{ minWidth: 0 }}>
        <span>Adjustment Decreased</span>
        <strong>{quantity(totalAdjustmentOut)}</strong>
      </div>
    </div>
  </div>

  {/* STOCK OUT REVERSED */}
  <div className="history-summary-card">
    <div className="history-summary-icon green">
      <FaUndo />
    </div>
    <div>
      <span>Stock Out Reversed</span>
      <strong>{quantity(totalReversalIn)}</strong>
    </div>
  </div>

  {/* STOCK IN REVERSED */}
  <div className="history-summary-card">
    <div className="history-summary-icon orange">
      <FaUndo />
    </div>
    <div>
      <span>Stock In Reversed</span>
      <strong>{quantity(totalReversalOut)}</strong>
    </div>
  </div>

  {/* PRODUCTS */}
  <div className="history-summary-card">
    <div className="history-summary-icon purple">
      <FaBox />
    </div>
    <div>
      <span>Products</span>
      <strong>{totalProducts}</strong>
    </div>
  </div>

  {/* CURRENT STOCK */}
  <div className="history-summary-card">
    <div className="history-summary-icon blue">
      <FaWarehouse />
    </div>
    <div>
      <span>Current Stock</span>
      <strong>{quantity(totalCurrentStock)}</strong>
    </div>
  </div>
</div>

      {/* FILTERS */}

      <div className="history-filter-card">
        <div className="history-filter-title">
          <FaFilter />
          <h3>Filter Stock History</h3>
        </div>

        <div className="history-filter-grid">
          <div className="history-field history-search-field">
            <label>Search</label>

            <div className="history-search-input">
              <FaSearch />

              <input
                type="text"
                placeholder="Transaction, SKU, product, receiver, site..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") loadHistory();
                }}
              />
            </div>
          </div>

          <div className="history-field">
            <label>Category</label>

            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setProduct("");
              }}
            >
              <option value="">All Categories</option>

              {data.categories.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <div className="history-field">
            <label>Product</label>

            <select
              value={product}
              onChange={(e) => setProduct(e.target.value)}
            >
              <option value="">All Products</option>

              {filteredProducts.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name} {item.sku ? `(${item.sku})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="history-field">
            <label>Warehouse</label>

            <select
              value={warehouse}
              onChange={(e) => setWarehouse(e.target.value)}
            >
              <option value="">All Warehouses</option>

              {data.warehouses.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name} ({item.code})
                </option>
              ))}
            </select>
          </div>

          <div className="history-field">
            <label>Transaction Type</label>

            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="">All Transactions</option>
              <option value="STOCK_IN">Stock In</option>
              <option value="STOCK_OUT">Stock Out</option>
              <option value="ADJUSTMENT">Adjustment</option>
              <option value="RETURN">Return</option>
              <option value="WAREHOUSE_TRANSFER">Warehouse Transfer</option>
              <option value="REVERSAL">Reversal</option>
            </select>
          </div>

          <div className="history-field">
            <label>From Date</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>

          <div className="history-field">
            <label>To Date</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
        </div>

        <div className="history-filter-actions">
          <button
            type="button"
            className="history-apply-button"
            onClick={() => loadHistory()}
          >
            Apply Filters
          </button>

          <button
            type="button"
            className="history-clear-button"
            onClick={clearFilters}
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* TABS */}

      <div className="history-tabs">
        {[
          ["transactions", "Transaction History"],
          ["ledger", "Product Stock Ledger"],
          ["received", "Recently Received"],
          ["category-summary", "Category-Wise Summary"],
          ["product-summary", "Product-Wise Summary"],
          ["product-history", "Product History"],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={activeTab === value ? "active" : ""}
            onClick={() => {
              setActiveTab(value);

              if (value === "product-history") {
                setHistoryProduct(product || "");
                setHistorySearch("");
                setHistoryPage(1);
              }
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <div className="history-error">{error}</div>}

      {success && (
        <div
          className="history-success"
          style={{
            padding: "12px 16px",
            marginBottom: "16px",
            borderRadius: "8px",
            background: "#e8f8ee",
            color: "#16733b",
            border: "1px solid #b9e8ca",
          }}
        >
          {success}
        </div>
      )}

      {loading ? (
        <div className="history-loading">
          Loading stock transaction history...
        </div>
      ) : (
        <>
          {/* TRANSACTION HISTORY */}

          {activeTab === "transactions" && (
            <div className="history-table-card">
              <div className="history-table-heading">
                <div>
                  <h3>Transaction Statement</h3>
                  <p>
                    {data.transactions.length} transactions, including
                    warehouse transfers and reversal records.
                  </p>
                </div>
              </div>

              <div className="history-table-wrapper history-transactions-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Transaction No.</th>
                      <th>Type / Status</th>
                      <th>Warehouse / Transfer Route</th>
                      <th>Supplier / Customer</th>
                      <th>Receiver / Issued To</th>
                      <th>Site / Destination</th>
                      <th>Product Details</th>
                      <th>Total Quantity</th>
                      <th>Document / Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {sortedTransactions.length === 0 ? (
                      <tr>
                        <td colSpan="10" className="history-empty">
                          No transactions found.
                        </td>
                      </tr>
                    ) : (
                      sortedTransactions.map((transaction) => (
                        <tr key={transaction._id}>
                          <td>{formatDate(transaction.transactionDate)}</td>

                          <td>
                            <strong className="history-transaction-number">
                              {transaction.transactionNumber}
                            </strong>

                            <small>{transaction.referenceNumber || ""}</small>

                            {isTransfer(transaction) && (
                              <small>
                                Transfer Ref: {getTransferReference(transaction)}
                              </small>
                            )}

                            {isTransferReversal(transaction) && (
                              <small>
                                Transfer Ref: {getTransferReference(transaction)}
                              </small>
                            )}

                            {transaction.originalTransactionNumber && (
                              <small>
                                Original: {transaction.originalTransactionNumber}
                              </small>
                            )}
                          </td>

                          <td>
                            <span
                              className={`history-type-badge ${transaction.transactionType?.toLowerCase()}`}
                            >
                              {transactionLabel(transaction.transactionType)}
                            </span>

                            <div style={{ marginTop: "6px" }}>
                              <span
                                style={{
                                  display: "inline-block",
                                  padding: "3px 8px",
                                  borderRadius: "20px",
                                  fontSize: "11px",
                                  fontWeight: 700,
                                  background:
                                    transaction.status === "REVERSED"
                                      ? "#fde8e8"
                                      : transaction.transactionType === "REVERSAL"
                                        ? "#e8efff"
                                        : "#e8f8ee",
                                  color:
                                    transaction.status === "REVERSED"
                                      ? "#b42318"
                                      : transaction.transactionType === "REVERSAL"
                                        ? "#254fa5"
                                        : "#16733b",
                                }}
                              >
                                {transaction.status || "POSTED"}
                              </span>
                            </div>
                          </td>

                          <td>
                            {isTransfer(transaction) ||
                              isTransferReversal(transaction) ? (
                              <div className="history-transfer-route">
                                <strong>
                                  {getSourceWarehouse(transaction)}
                                </strong>

                                <span style={{ color: "#008eb9" }}>
                                  <FaExchangeAlt /> →
                                </span>

                                <strong>
                                  {getDestinationWarehouse(transaction)}
                                </strong>

                                <small>
                                  {isTransferReversal(transaction)
                                    ? "Transfer Reversal"
                                    : "Internal Warehouse Transfer"}
                                </small>
                              </div>
                            ) : (
                              transaction.warehouse?.name || "-"
                            )}
                          </td>

                          <td>
                            <strong>
                              {getTransactionParty(transaction)}
                            </strong>

                            {transaction.transactionType === "STOCK_IN" && (
                              <>
                                <small>
                                  Contact:{" "}
                                  {transaction.vendorContactPerson ||
                                    transaction.vendor?.contactPerson ||
                                    "-"}
                                </small>
                                <small>
                                  Phone:{" "}
                                  {transaction.vendorPhone ||
                                    transaction.vendor?.phone ||
                                    "-"}
                                </small>
                              </>
                            )}

                            {transaction.transactionType === "STOCK_OUT" && (
                              <>
                                <small>
                                  Client: {getClientName(transaction)}
                                </small>
                                <small>
                                  Contact:{" "}
                                  {transaction.clientContactPerson ||
                                    transaction.client?.contactPerson ||
                                    "-"}
                                </small>
                                <small>
                                  Phone:{" "}
                                  {transaction.clientPhone ||
                                    transaction.client?.phone ||
                                    "-"}
                                </small>
                              </>
                            )}

                            {(isTransfer(transaction) ||
                              isTransferReversal(transaction)) && (
                                <small>Internal Stock Movement</small>
                              )}
                          </td>

                          <td>
                            {transaction.transactionType === "STOCK_OUT" ? (
                              <>
                                <strong>{getReceiverName(transaction)}</strong>
                                <small>Phone: {getReceiverPhone(transaction)}</small>
                                <small>
                                  Issued To: {transaction.issuedTo || "-"}
                                </small>
                              </>
                            ) : (
                              "-"
                            )}
                          </td>

                          <td>
                            {transaction.transactionType === "STOCK_OUT" ? (
                              <>
                                <strong>
                                  {transaction.siteName ||
                                    getProjectName(transaction)}
                                </strong>
                                <small>{getSiteAddress(transaction)}</small>
                              </>
                            ) : isTransfer(transaction) ||
                              isTransferReversal(transaction) ? (
                              <small>Internal warehouse movement</small>
                            ) : (
                              "-"
                            )}
                          </td>

                          <td>
                            <div className="history-product-list">
                              {(transaction.items || []).map((item, index) => {
                                const ledgerRow = getProductRunningBalance(
                                  transaction,
                                  item
                                );

                                const isCurrent = isCurrentProductBalance(
                                  transaction,
                                  item,
                                  ledgerRow
                                );

                                return (
                                  <div
                                    className="history-product-entry"
                                    key={item._id || index}
                                  >
                                    <strong>
                                      {item.product?.name || "Product"}
                                    </strong>

                                    <small>
                                      SKU: {item.product?.sku || "-"}
                                    </small>

                                    <span>
                                      Qty: {quantity(item.quantity)}{" "}
                                      {item.product?.unit || "PCS"}
                                    </span>

                                    {ledgerRow && (
                                      <div className="history-transaction-balance">
                                        <span>Running Balance:</span>

                                        <strong>
                                          {quantity(ledgerRow.balance)}{" "}
                                          {ledgerRow.unit ||
                                            item.product?.unit ||
                                            "PCS"}
                                        </strong>

                                        {isCurrent && (
                                          <small className="history-current-label">
                                            Current Balance
                                          </small>
                                        )}
                                      </div>
                                    )}

                                    {item.remarks && (
                                      <small>Note: {item.remarks}</small>
                                    )}
                                  </div>
                                );
                              })}
                            </div>

                            {transaction.reversalReason && (
                              <small style={{ color: "#b42318" }}>
                                Reversal reason: {transaction.reversalReason}
                              </small>
                            )}
                          </td>

                          <td>
                            <strong>
                              {quantity(transaction.totalQuantity)}
                            </strong>
                          </td>

                          <td>
                            <div className="history-row-actions">
                              <button
                                type="button"
                                title="View details"
                                onClick={() => openDetails(transaction)}
                              >
                                <FaEye />
                              </button>

                              <button
                                type="button"
                                title="Print transaction document"
                                onClick={() => printTransaction(transaction)}
                              >
                                <FaFilePdf />
                              </button>

                              {canReverseTransaction(transaction) && (
                                <button
                                  type="button"
                                  title="Reverse this transaction"
                                  onClick={() =>
                                    openReversalModal(transaction)
                                  }
                                  style={{ color: "#b42318" }}
                                >
                                  <FaUndo />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* PRODUCT STOCK LEDGER */}

          {activeTab === "ledger" && (
            <div className="history-table-card">
              <div className="history-table-heading">
                <div>
                  <h3>Product Stock Ledger</h3>
                  <p>
                    {selectedCategoryName} / {selectedProductName}
                  </p>
                </div>

                <button
                  type="button"
                  className="history-small-print"
                  onClick={printCategoryStatement}
                >
                  <FaPrint /> Print Statement
                </button>
              </div>

              <div className="history-product-summary">
                <h3>Latest Running Balance</h3>
                <p>
                  Current closing balance based on posted stock movements.
                </p>

                <div className="history-table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>SKU</th>
                        <th>Warehouse</th>
                        <th>Total Received</th>
                        <th>Total Issued</th>
                        <th>Reversal In</th>
                        <th>Reversal Out</th>
                        <th>Adjustment Increased</th>
                        <th>Adjustment Decreased</th>
                        <th>Latest / Current Balance</th>
                        <th>Last Movement</th>
                      </tr>
                    </thead>

                    <tbody>
                      {data.productSummary.map((item, index) => (
                        <tr
                          key={`${item.productId}-${item.warehouseId}-${index}`}
                        >
                          <td>
                            <strong>{item.productName}</strong>
                            <small>{item.category}</small>
                          </td>

                          <td>{item.sku || "-"}</td>
                          <td>{getWarehouseName(item.warehouse)}</td>

                          <td className="history-positive">
                            {quantity(item.totalReceived)} {item.unit}
                          </td>

                          <td className="history-negative">
                            {quantity(item.totalIssued)} {item.unit}
                          </td>

                          <td className="history-positive">
                            {quantity(item.totalReversalIn)} {item.unit}
                          </td>

                          <td className="history-negative">
                            {quantity(item.totalReversalOut)} {item.unit}
                          </td>

                          <td className="history-positive">
                            {quantity(item.totalAdjustmentIn)} {item.unit}
                          </td>

                          <td className="history-negative">
                            {quantity(item.totalAdjustmentOut)} {item.unit}
                          </td>

                          <td>
                            <strong className="history-latest-balance">
                              {quantity(
                                item.currentBalance ??
                                item.currentStock ??
                                item.latestBalance ??
                                item.balance
                              )}{" "}
                              {item.unit}
                            </strong>
                            <small>Current Stock</small>
                          </td>

                          <td>
                            {formatDate(item.latestMovementDate)}
                            <small>
                              {item.latestTransactionNumber || "-"}
                            </small>
                          </td>
                        </tr>
                      ))}

                      {data.productSummary.length === 0 && (
                        <tr>
                          <td colSpan="7" className="history-empty">
                            No product balances available.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="history-product-summary">
                <h3>Detailed Product Movement</h3>
                <p>
                  Every entry shows the balance immediately after that movement.
                </p>

                <div className="history-table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Transaction</th>
                        <th>Product</th>
                        <th>SKU</th>
                        <th>Warehouse</th>
                        <th>Movement</th>
                        <th>Purpose</th>
                        <th>Received</th>
                        <th>Issued</th>
                        <th>Reversal In</th>
                        <th>Reversal Out</th>
                        <th>Running Balance</th>
                        <th>Receiver / Issued To</th>
                        <th>Client / Project</th>
                        <th>Destination / Site Address</th>
                        <th>Contact</th>
                        <th>Remarks</th>
                      </tr>
                    </thead>

                    <tbody>
                      {data.ledger.length === 0 ? (
                        <tr>
                          <td colSpan="17" className="history-empty">
                            No ledger entries found.
                          </td>
                        </tr>
                      ) : (
                        data.ledger.map((row, index) => (
                          <tr
                            key={`${row.transactionId}-${row.productId}-${index}`}
                            className={`product-history-highlight-row ${row.transactionType === "STOCK_IN"
                              ? "highlight-stock-in"
                              : row.transactionType === "STOCK_OUT"
                                ? "highlight-stock-out"
                                : row.transactionType === "RETURN"
                                  ? "highlight-return"
                                  : row.transactionType === "REVERSAL"
                                    ? "highlight-reversal"
                                    : row.transactionType === "ADJUSTMENT"
                                      ? "highlight-adjustment"
                                      : ""
                              }`}
                          >
                            <td>{formatDate(row.transactionDate)}</td>

                            <td>
                              <strong>{row.transactionNumber}</strong>
                              <small>
                                {transactionLabel(row.transactionType)}
                              </small>
                              <small>
                                Ref:{" "}
                                {row.transferReference ||
                                  row.referenceNumber ||
                                  "-"}
                              </small>
                              {row.status === "REVERSED" && (
                                <small style={{ color: "#b42318" }}>
                                  REVERSED
                                </small>
                              )}
                            </td>

                            <td>
                              <strong>{row.productName}</strong>
                              <small>{row.category}</small>
                            </td>

                            <td>{row.sku || "-"}</td>

                            <td>
                              <strong>{getWarehouseName(row.warehouse)}</strong>

                              {(Number(row.transferIn || 0) > 0 ||
                                Number(row.transferOut || 0) > 0) && (
                                  <small>
                                    {row.sourceWarehouseName || "-"} →{" "}
                                    {row.destinationWarehouseName || "-"}
                                  </small>
                                )}
                            </td>

                            <td>
                              <MovementBadge row={row} />
                            </td>

                            <td>
                              <span
                                style={{
                                  display: "inline-block",
                                  padding: "5px 9px",
                                  borderRadius: "6px",
                                  background: row.purpose ? "#f0f4ff" : "#f2f4f7",
                                  color: row.purpose ? "#3538a8" : "#667085",
                                  fontSize: "11px",
                                  fontWeight: 700,
                                  border: "1px solid #d9ddf5",
                                }}
                              >
                                {row.purpose || "Not specified"}
                              </span>
                            </td>

                            <td className="history-positive">
                              {row.received > 0
                                ? `+${quantity(row.received)} ${row.unit}`
                                : "-"}
                            </td>

                            <td className="history-negative">
                              {row.issued > 0
                                ? `-${quantity(row.issued)} ${row.unit}`
                                : "-"}
                            </td>

                            <td className="history-positive">
                              {Number(row.reversalIn || 0) > 0
                                ? `+${quantity(row.reversalIn)} ${row.unit}`
                                : "-"}
                            </td>

                            <td className="history-negative">
                              {Number(row.reversalOut || 0) > 0
                                ? `-${quantity(row.reversalOut)} ${row.unit}`
                                : "-"}
                            </td>

                            <td>
                              <strong className="history-latest-balance">
                                {quantity(row.balance)} {row.unit}
                              </strong>
                            </td>

                            <td>
                              {row.issued > 0 ? (
                                <>
                                  <strong>{row.receiverName || "-"}</strong>
                                  <small>
                                    Issued To: {row.issuedTo || "-"}
                                  </small>
                                </>
                              ) : (
                                "-"
                              )}
                            </td>

                            <td>
                              {row.issued > 0 ? (
                                <>
                                  <strong>{row.clientName || "-"}</strong>
                                  <small>
                                    Project:{" "}
                                    {row.projectName || row.siteName || "-"}
                                  </small>
                                </>
                              ) : (
                                "-"
                              )}
                            </td>

                            <td>
                              {row.issued > 0 ? (
                                <>
                                  <strong>
                                    {row.destinationAddress || "-"}
                                  </strong>
                                  <small>
                                    Site: {row.siteAddress || "-"}
                                  </small>
                                </>
                              ) : (
                                "-"
                              )}
                            </td>

                            <td>
                              {row.issued > 0 ? (
                                <>
                                  <strong>{row.receiverPhone || "-"}</strong>
                                  <small>
                                    Client: {row.clientPhone || "-"}
                                  </small>
                                </>
                              ) : (
                                row.vendorPhone || "-"
                              )}
                            </td>

                            <td>
                              {row.itemRemarks ||
                                row.transactionRemarks ||
                                row.deliveryNotes ||
                                "-"}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* PRODUCT HISTORY */}

          {activeTab === "product-history" && (
            <div className="history-table-card product-history-panel">
              <div className="history-table-heading">
                <div>
                  <h3>Product History & Stock Ledger</h3>
                  <p>
                    Complete movement history, purchases, warehouse transfers
                    and stock balances for the selected product.
                  </p>
                </div>

                <button
                  type="button"
                  className="history-small-print"
                  onClick={() => window.print()}
                >
                  <FaPrint /> Print / Save PDF
                </button>
              </div>

              <div className="product-history-toolbar">
                <div className="history-field">
                  <label>Select Product</label>

                  <select
                    value={historyProduct}
                    onChange={(e) => {
                      setHistoryProduct(e.target.value);
                      setHistoryPage(1);
                      setHistorySearch("");
                    }}
                  >
                    <option value="">Select a product</option>

                    {data.products.map((item) => (
                      <option key={item._id} value={item._id}>
                        {item.name} {item.sku ? `(${item.sku})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="history-field product-history-search">
                  <label>Search Product Movements</label>

                  <input
                    type="text"
                    value={historySearch}
                    placeholder="Transaction, reference, supplier, client..."
                    onChange={(e) => {
                      setHistorySearch(e.target.value);
                      setHistoryPage(1);
                    }}
                  />
                </div>
              </div>

              {!historyProduct ? (
                <div className="history-empty product-history-empty">
                  <FaBox />
                  <h3>Select a Product</h3>
                  <p>
                    Choose a product above to view its complete stock history.
                  </p>
                </div>
              ) : (
                <>
                  <div className="product-history-information">
                    <div className="product-history-image">
                      {selectedHistoryProduct?.image ? (
                        <img
                          src={selectedHistoryProduct.image}
                          alt={selectedHistoryProduct.name}
                        />
                      ) : (
                        <FaBox />
                      )}
                    </div>

                    <div className="product-history-details">
                      <h2>
                        {selectedHistoryProduct?.name || "Product"}
                      </h2>

                      <div className="product-history-meta">
                        <span>
                          SKU: {selectedHistoryProduct?.sku || "-"}
                        </span>
                        <span>
                          Category:{" "}
                          {getProductCategory(selectedHistoryProduct) || "-"}
                        </span>
                        <span>
                          Brand: {getProductBrand(selectedHistoryProduct) || "-"}
                        </span>
                        <span>
                          Series:{" "}
                          {getProductSeries(selectedHistoryProduct) || "-"}
                        </span>
                        <span>
                          Unit: {selectedHistoryProduct?.unit || "PCS"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="product-history-summary-grid">
                    <div className="product-history-summary-card">
                      <span>Opening Balance</span>
                      <strong>
                        {quantity(productHistorySummary.openingBalance)}
                      </strong>
                      <small>Before first recorded movement</small>
                    </div>

                    <div className="product-history-summary-card received">
                      <span>Total Received</span>
                      <strong>
                        +{quantity(productHistorySummary.totalReceived)}
                      </strong>
                      <small>Incoming stock movements</small>
                    </div>

                    <div className="product-history-summary-card issued">
                      <span>Total Issued</span>
                      <strong>
                        -{quantity(productHistorySummary.totalIssued)}
                      </strong>
                      <small>Outgoing stock movements</small>
                    </div>

                    <div className="product-history-summary-card">
                      <span>Transfer In</span>
                      <strong>
                        +{quantity(productHistorySummary.transferIn)}
                      </strong>
                      <small>Received from other warehouses</small>
                    </div>

                    <div className="product-history-summary-card">
                      <span>Transfer Out</span>
                      <strong>
                        -{quantity(productHistorySummary.transferOut)}
                      </strong>
                      <small>Sent to other warehouses</small>
                    </div>

                    <div className="product-history-summary-card">
                      <span>Reversal In</span>
                      <strong>+{quantity(productHistorySummary.reversalIn)}</strong>
                      <small>Stock Out Reversed</small>
                    </div>

                    <div className="product-history-summary-card">
                      <span>Reversal Out</span>
                      <strong>-{quantity(productHistorySummary.reversalOut)}</strong>
                      <small>Stock In Reversed</small>
                    </div>

                    <div className="product-history-summary-card">
                      <span>Net Issued</span>
                      <strong>{quantity(productHistorySummary.netIssued)}</strong>
                      <small>Total issued less reversed issues</small>
                    </div>

                    <div className="product-history-summary-card current">
                      <span>Current Balance</span>
                      <strong>
                        {quantity(productHistorySummary.currentBalance)}
                      </strong>
                      <small>Latest recorded ledger balance</small>
                    </div>

                    <div className="product-history-summary-card">
                      <span>Total Movements</span>
                      <strong>
                        {quantity(productHistorySummary.totalMovements)}
                      </strong>
                      <small>Recorded stock entries</small>
                    </div>
                  </div>

                  {/* COMPLETE MOVEMENT HISTORY */}

                  <div className="product-history-section">
                    <div className="product-history-section-heading">
                      <div>
                        <h3>Complete Movement History</h3>
                        <p>
                          Chronological record of every stock movement,
                          including warehouse transfers.
                        </p>
                      </div>

                      <select
                        value={historyPageSize}
                        onChange={(e) => {
                          setHistoryPageSize(Number(e.target.value));
                          setHistoryPage(1);
                        }}
                      >
                        <option value="25">25 Rows</option>
                        <option value="50">50 Rows</option>
                        <option value="100">100 Rows</option>
                      </select>
                    </div>

                    <div className="history-table-wrapper product-history-table-wrapper">
                      <table>
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Transaction</th>
                            <th>Movement Type</th>
                            <th>Warehouse / Route</th>
                            <th>Received</th>
                            <th>Issued</th>
                            <th>Reversal In</th>
                            <th>Reversal Out</th>
                            <th>Running Balance</th>
                            <th>Supplier / Vendor</th>
                            <th>Client / Project</th>
                            <th>Receiver / Issued To</th>
                            <th>Reference</th>
                            <th>Remarks</th>
                            <th>Details</th>
                          </tr>
                        </thead>

                        <tbody>
                          {paginatedProductHistory.length === 0 ? (
                            <tr>
                              <td colSpan="15" className="history-empty">
                                No movement records found for this product.
                              </td>
                            </tr>
                          ) : (
                            paginatedProductHistory.map((row, index) => {
                              const movementColors = {
                                STOCK_IN: {
                                  background: "#e8f8ee",
                                  color: "#16733b",
                                },
                                STOCK_OUT: {
                                  background: "#fff0ed",
                                  color: "#b42318",
                                },
                                RETURN: {
                                  background: "#e6f7f7",
                                  color: "#087e8b",
                                },
                                REVERSAL: {
                                  background: "#f2eaff",
                                  color: "#6941c6",
                                },
                                ADJUSTMENT: {
                                  background: "#fff5df",
                                  color: "#a15c00",
                                },
                                WAREHOUSE_TRANSFER: {
                                  background: "#e6f7ff",
                                  color: "#087eaa",
                                },
                              };

                              const movementStyle =
                                movementColors[row.transactionType] || {
                                  background: "#f1f3f5",
                                  color: "#344054",
                                };

                              const transaction = data.transactions.find(
                                (item) =>
                                  getId(item._id) ===
                                  getId(row.transactionId)
                              );

                              return (
                                <tr
                                  key={`${row.transactionId}-${row.productId}-${index}`}
                                  className="product-history-highlight-row"
                                >
                                  <td>{formatDate(row.transactionDate)}</td>

                                  <td>
                                    <strong>
                                      {row.transactionNumber || "-"}
                                    </strong>
                                    {row.status === "REVERSED" && (
                                      <small className="product-history-reversed">
                                        REVERSED
                                      </small>
                                    )}
                                  </td>

                                  <td>
                                    <MovementBadge row={row} />
                                  </td>

                                  <td>
                                    <strong>{getWarehouseName(row.warehouse)}</strong>

                                    {(Number(row.transferIn || 0) > 0 ||
                                      Number(row.transferOut || 0) > 0) && (
                                        <small>
                                          {row.sourceWarehouseName || "-"} →{" "}
                                          {row.destinationWarehouseName || "-"}
                                        </small>
                                      )}
                                  </td>

                                  <td className="history-positive">
                                    {Number(row.received || 0) > 0
                                      ? `+${quantity(row.received)} ${row.unit || ""}`
                                      : "-"}
                                  </td>

                                  <td className="history-negative">
                                    {Number(row.issued || 0) > 0
                                      ? `-${quantity(row.issued)} ${row.unit || ""}`
                                      : "-"}
                                  </td>

                                  <td className="history-positive">
                                    {Number(row.reversalIn || 0) > 0
                                      ? `+${quantity(row.reversalIn)} ${row.unit || ""}`
                                      : "-"}
                                  </td>

                                  <td className="history-negative">
                                    {Number(row.reversalOut || 0) > 0
                                      ? `-${quantity(row.reversalOut)} ${row.unit || ""}`
                                      : "-"}
                                  </td>

                                  <td>
                                    <strong className="history-latest-balance">
                                      {quantity(row.balance)} {row.unit || ""}
                                    </strong>
                                  </td>

                                  <td>
                                    {row.vendorName || "-"}
                                    {row.vendorPhone && (
                                      <small>{row.vendorPhone}</small>
                                    )}
                                  </td>

                                  <td>
                                    {row.clientName || "-"}
                                    {row.projectName && (
                                      <small>{row.projectName}</small>
                                    )}
                                  </td>

                                  <td>
                                    {row.receiverName || row.issuedTo || "-"}
                                    {row.receiverPhone && (
                                      <small>{row.receiverPhone}</small>
                                    )}
                                  </td>

                                  <td>
                                    {row.transferReference ||
                                      row.referenceNumber ||
                                      "-"}
                                  </td>

                                  <td>
                                    {row.itemRemarks ||
                                      row.transactionRemarks ||
                                      row.deliveryNotes ||
                                      "-"}
                                  </td>

                                  <td>
                                    <button
                                      type="button"
                                      className="product-history-view-button"
                                      disabled={!transaction}
                                      onClick={() =>
                                        openProductHistoryTransaction(
                                          row.transactionId
                                        )
                                      }
                                    >
                                      <FaEye /> View
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div className="product-history-pagination">
                      <span>
                        Showing{" "}
                        {productHistoryRows.length === 0
                          ? 0
                          : (historyPage - 1) * historyPageSize + 1}
                        {" "}to{" "}
                        {Math.min(
                          historyPage * historyPageSize,
                          productHistoryRows.length
                        )}
                        {" "}of {productHistoryRows.length} movements
                      </span>

                      <div>
                        <button
                          type="button"
                          disabled={historyPage <= 1}
                          onClick={() =>
                            setHistoryPage((page) =>
                              Math.max(1, page - 1)
                            )
                          }
                        >
                          Previous
                        </button>

                        <strong>
                          Page {historyPage} of {productHistoryPages}
                        </strong>

                        <button
                          type="button"
                          disabled={historyPage >= productHistoryPages}
                          onClick={() =>
                            setHistoryPage((page) =>
                              Math.min(productHistoryPages, page + 1)
                            )
                          }
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* PURCHASE HISTORY */}

                  <div className="product-history-section">
                    <div className="product-history-section-heading">
                      <div>
                        <h3>Purchase & Stock-In History</h3>
                        <p>
                          Incoming stock records with supplier and purchase
                          information. Internal warehouse transfers are
                          displayed separately above.
                        </p>
                      </div>
                    </div>

                    <div className="history-table-wrapper">
                      <table>
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Purchase Transaction</th>
                            <th>Supplier</th>
                            <th>Warehouse</th>
                            <th>Quantity Received</th>
                            <th>Unit Rate</th>
                            <th>Remarks</th>
                            <th>Details</th>
                          </tr>
                        </thead>

                        <tbody>
                          {data.ledger
                            .filter(
                              (row) =>
                                getId(row.productId) === historyProduct &&
                                Number(row.received || 0) > 0 &&
                                Number(row.transferIn || 0) === 0
                            )
                            .sort(
                              (a, b) =>
                                new Date(b.transactionDate) -
                                new Date(a.transactionDate)
                            )
                            .map((row, index) => {
                              const transaction = data.transactions.find(
                                (item) =>
                                  getId(item._id) ===
                                  getId(row.transactionId)
                              );

                              const transactionItem =
                                transaction?.items?.find(
                                  (item) =>
                                    getId(
                                      item.product?._id || item.productId
                                    ) === historyProduct
                                );

                              return (
                                <tr
                                  key={`${row.transactionId}-purchase-${index}`}
                                >
                                  <td>{formatDate(row.transactionDate)}</td>

                                  <td>
                                    <strong>
                                      {row.transactionNumber || "-"}
                                    </strong>
                                  </td>

                                  <td>{row.vendorName || "-"}</td>
                                  <td>{getWarehouseName(row.warehouse)}</td>

                                  <td className="history-positive">
                                    +{quantity(row.received)} {row.unit || ""}
                                  </td>

                                  <td>
                                    {transactionItem?.unitPrice !== undefined
                                      ? quantity(transactionItem.unitPrice)
                                      : "-"}
                                  </td>

                                  <td>
                                    {row.itemRemarks ||
                                      row.transactionRemarks ||
                                      "-"}
                                  </td>

                                  <td>
                                    <button
                                      type="button"
                                      className="product-history-view-button"
                                      disabled={!transaction}
                                      onClick={() =>
                                        openProductHistoryTransaction(
                                          row.transactionId
                                        )
                                      }
                                    >
                                      <FaEye /> View
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}

                          {data.ledger.filter(
                            (row) =>
                              getId(row.productId) === historyProduct &&
                              Number(row.received || 0) > 0 &&
                              Number(row.transferIn || 0) === 0
                          ).length === 0 && (
                              <tr>
                                <td colSpan="8" className="history-empty">
                                  No purchase or stock-in records found.
                                </td>
                              </tr>
                            )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* RECENTLY RECEIVED */}

          {activeTab === "received" && (
            <div className="history-table-card">
              <div className="history-table-heading">
                <div>
                  <h3>Recently Received Products</h3>
                  <p>
                    Latest incoming stock entries, including stock received
                    from another warehouse.
                  </p>
                </div>
              </div>

              <div className="history-table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Transaction / Reference</th>
                      <th>Movement Type</th>
                      <th>Product</th>
                      <th>SKU</th>
                      <th>Category</th>
                      <th>Supplier / Source Warehouse</th>
                      <th>Warehouse</th>
                      <th>Received</th>
                      <th>Product Remarks</th>
                    </tr>
                  </thead>

                  <tbody>
                    {data.recentReceived.length === 0 ? (
                      <tr>
                        <td colSpan="10" className="history-empty">
                          No received products found.
                        </td>
                      </tr>
                    ) : (
                      data.recentReceived.map((row, index) => (
                        <tr
                          key={`${row.transactionId}-${row.productId}-${index}`}
                          className="product-history-highlight-row"
                        >
                          <td>{formatDate(row.transactionDate)}</td>

                          <td>
                            <strong>{row.transactionNumber}</strong>
                            <small>
                              {row.transferReference ||
                                row.referenceNumber ||
                                "-"}
                            </small>
                          </td>

                          <td>
                            <MovementBadge row={row} />
                          </td>

                          <td>
                            <strong>{row.productName}</strong>
                          </td>

                          <td>{row.sku || "-"}</td>
                          <td>{row.category || "-"}</td>

                          <td>
                            {Number(row.transferIn || 0) > 0
                              ? row.sourceWarehouseName || "-"
                              : row.vendorName || "-"}

                            {Number(row.transferIn || 0) > 0 && (
                              <small>Internal Transfer</small>
                            )}
                          </td>

                          <td>{getWarehouseName(row.warehouse)}</td>

                          <td className="history-positive">
                            +
                            {quantity(
                              Number(row.received || 0) +
                              Number(row.transferIn || 0)
                            )}{" "}
                            {row.unit}
                          </td>

                          <td>
                            {row.itemRemarks ||
                              row.transactionRemarks ||
                              "-"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "category-summary" &&
            renderCategorySummary()}

          {activeTab === "product-summary" &&
            renderProductSummary()}
        </>
      )}

      {/* REVERSAL MODAL */}

      {reversalTransaction && (
        <div
          className="history-modal-overlay"
          onClick={closeReversalModal}
        >
          <div
            className="history-detail-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="history-modal-heading">
              <div>
                <h2>Reverse Stock Transaction</h2>
                <p>{reversalTransaction.transactionNumber}</p>
              </div>

              <button
                type="button"
                onClick={closeReversalModal}
                disabled={reversing}
              >
                <FaTimes />
              </button>
            </div>

            <div
              style={{
                padding: "14px",
                marginBottom: "18px",
                borderRadius: "8px",
                background: "#fff4e5",
                color: "#8a4b08",
                border: "1px solid #f3d3a5",
              }}
            >
              <strong>Important:</strong>
              <p style={{ margin: "6px 0 0" }}>
                This action creates a separate reversal record and updates
                warehouse stock balances. The original transaction remains
                in history and cannot be reversed again.
              </p>
            </div>

            <div className="history-detail-grid">
              <div>
                <span>Transaction Number</span>
                <strong>{reversalTransaction.transactionNumber}</strong>
              </div>

              <div>
                <span>Transaction Type</span>
                <strong>
                  {transactionLabel(reversalTransaction.transactionType)}
                </strong>
              </div>

              <div>
                <span>Date</span>
                <strong>
                  {formatDate(reversalTransaction.transactionDate)}
                </strong>
              </div>

              <div>
                <span>Source Warehouse</span>
                <strong>
                  {getSourceWarehouse(reversalTransaction)}
                </strong>
              </div>

              {isTransfer(reversalTransaction) && (
                <div>
                  <span>Destination Warehouse</span>
                  <strong>
                    {getDestinationWarehouse(reversalTransaction)}
                  </strong>
                </div>
              )}

              <div>
                <span>Total Quantity</span>
                <strong>
                  {quantity(reversalTransaction.totalQuantity)}
                </strong>
              </div>
            </div>

            <div className="history-field" style={{ marginTop: "20px" }}>
              <label>
                Reason for Reversal{" "}
                <span style={{ color: "#b42318" }}>*</span>
              </label>

              <textarea
                rows={4}
                value={reversalReason}
                onChange={(e) => setReversalReason(e.target.value)}
                placeholder="Explain why this stock transaction needs to be reversed..."
                disabled={reversing}
                style={{
                  width: "100%",
                  padding: "12px",
                  border: "1px solid #d0d5dd",
                  borderRadius: "8px",
                  resize: "vertical",
                  font: "inherit",
                  boxSizing: "border-box",
                }}
              />

              <small>
                Minimum 5 characters. This reason will be permanently saved
                in the transaction audit history.
              </small>
            </div>

            <div className="history-modal-actions">
              <button
                type="button"
                className="history-print-button"
                onClick={submitReversal}
                disabled={reversing || reversalReason.trim().length < 5}
                style={{
                  background: "#b42318",
                  opacity:
                    reversing || reversalReason.trim().length < 5
                      ? 0.6
                      : 1,
                }}
              >
                {reversing ? (
                  <>
                    <FaSpinner className="history-spin" /> Reversing...
                  </>
                ) : (
                  <>
                    <FaUndo /> Confirm Reversal
                  </>
                )}
              </button>

              <button
                type="button"
                className="history-clear-button"
                onClick={closeReversalModal}
                disabled={reversing}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TRANSACTION DETAILS MODAL */}

      {selectedTransaction && documentMode !== "transaction" && (
        <div
          className="history-modal-overlay"
          onClick={() => setSelectedTransaction(null)}
        >
          <div
            className="history-detail-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="history-modal-heading">
              <div>
                <h2>Transaction Details</h2>
                <p>{selectedTransaction.transactionNumber}</p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedTransaction(null)}
              >
                <FaTimes />
              </button>
            </div>

            <div className="history-detail-grid">
              <div>
                <span>Transaction Date</span>
                <strong>
                  {formatDate(selectedTransaction.transactionDate)}
                </strong>
              </div>

              <div>
                <span>Transaction Type</span>
                <strong>
                  {transactionLabel(selectedTransaction.transactionType)}
                </strong>
              </div>

              <div>
                <span>Status</span>
                <strong>{selectedTransaction.status || "POSTED"}</strong>
              </div>

              <div>
                <span>Warehouse</span>
                <strong>
                  {selectedTransaction.warehouse?.name || "-"}
                </strong>
              </div>

              {(isTransfer(selectedTransaction) ||
                isTransferReversal(selectedTransaction)) && (
                  <>
                    <div>
                      <span>Source Warehouse</span>
                      <strong>
                        {getSourceWarehouse(selectedTransaction)}
                      </strong>
                    </div>

                    <div>
                      <span>Destination Warehouse</span>
                      <strong>
                        {getDestinationWarehouse(selectedTransaction)}
                      </strong>
                    </div>

                    <div>
                      <span>Transfer Reference</span>
                      <strong>
                        {getTransferReference(selectedTransaction)}
                      </strong>
                    </div>
                  </>
                )}

              <div>
                <span>Reference / Invoice</span>
                <strong>
                  {selectedTransaction.referenceNumber || "-"}
                </strong>
              </div>

              {selectedTransaction.originalTransactionNumber && (
                <div>
                  <span>Original Transaction</span>
                  <strong>
                    {selectedTransaction.originalTransactionNumber}
                  </strong>
                </div>
              )}

              <div>
                <span>Supplier</span>
                <strong>{getSupplierName(selectedTransaction)}</strong>
              </div>

              <div>
                <span>Supplier Contact Person</span>
                <strong>
                  {selectedTransaction.vendorContactPerson ||
                    selectedTransaction.vendor?.contactPerson ||
                    "-"}
                </strong>
              </div>

              <div>
                <span>Supplier Phone</span>
                <strong>
                  {selectedTransaction.vendorPhone ||
                    selectedTransaction.vendor?.phone ||
                    "-"}
                </strong>
              </div>

              <div>
                <span>Customer / Client</span>
                <strong>{getClientName(selectedTransaction)}</strong>
              </div>

              <div>
                <span>Client Contact</span>
                <strong>
                  {selectedTransaction.clientContactPerson ||
                    selectedTransaction.client?.contactPerson ||
                    "-"}
                </strong>
              </div>

              <div>
                <span>Client Phone</span>
                <strong>
                  {selectedTransaction.clientPhone ||
                    selectedTransaction.client?.phone ||
                    "-"}
                </strong>
              </div>

              <div>
                <span>Project / Site</span>
                <strong>{getProjectName(selectedTransaction)}</strong>
              </div>

              <div>
                <span>Project Address</span>
                <strong>
                  {selectedTransaction.siteAddress ||
                    selectedTransaction.project?.address ||
                    "-"}
                </strong>
              </div>
            </div>

            {selectedTransaction.reversalReason && (
              <div
                className="history-detail-notes"
                style={{
                  marginTop: "16px",
                  padding: "12px",
                  background: "#fff4e5",
                  borderRadius: "8px",
                }}
              >
                <span>Reversal Reason</span>
                <p>{selectedTransaction.reversalReason}</p>
              </div>
            )}

            {selectedTransaction.reversedAt && (
              <div className="history-detail-notes">
                <span>Reversed On</span>
                <p>
                  {new Date(
                    selectedTransaction.reversedAt
                  ).toLocaleString()}
                </p>
              </div>
            )}

            {selectedTransaction.transactionType === "STOCK_OUT" && (
              <div className="history-detail-items">
                <h3>
                  <FaUser /> Receiver & Dispatch Details
                </h3>

                <div className="history-detail-grid">
                  <div>
                    <span>Receiver Name</span>
                    <strong>
                      {selectedTransaction.receiverName || "-"}
                    </strong>
                  </div>

                  <div>
                    <span>Receiver Phone</span>
                    <strong>
                      {selectedTransaction.receiverPhone || "-"}
                    </strong>
                  </div>

                  <div>
                    <span>Issued To / Department</span>
                    <strong>
                      {selectedTransaction.issuedTo || "-"}
                    </strong>
                  </div>

                  <div>
                    <span>Delivery Notes</span>
                    <strong>
                      {selectedTransaction.deliveryNotes || "-"}
                    </strong>
                  </div>

                  <div className="history-detail-notes">
                    <span>
                      <FaMapMarkerAlt /> Destination / Site Address
                    </span>
                    <p>
                      {selectedTransaction.destinationAddress ||
                        selectedTransaction.siteAddress ||
                        "-"}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="history-detail-items">
              <h3>
                <FaBox /> Product Details
              </h3>

              <div className="history-table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>SKU</th>
                      <th>Category</th>
                      <th>Quantity</th>
                      <th>Product Remarks</th>
                    </tr>
                  </thead>

                  <tbody>
                    {(selectedTransaction.items || []).map((item, index) => (
                      <tr key={item._id || index}>
                        <td>
                          <strong>{item.product?.name || "Product"}</strong>
                        </td>
                        <td>{item.product?.sku || "-"}</td>
                        <td>{item.product?.category?.name || "-"}</td>
                        <td>
                          {quantity(item.quantity)}{" "}
                          {item.product?.unit || "PCS"}
                        </td>
                        <td>{item.remarks || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="history-detail-total">
              <span>Total Products</span>
              <strong>
                {(selectedTransaction.items || []).length}
              </strong>
              <span>Total Quantity</span>
              <strong>
                {quantity(selectedTransaction.totalQuantity)}
              </strong>
            </div>

            {selectedTransaction.purpose && (
              <div className="history-detail-notes">
                <span>Purpose</span>
                <p>{selectedTransaction.purpose}</p>
              </div>
            )}

            {(selectedTransaction.transactionRemarks ||
              selectedTransaction.remarks) && (
                <div className="history-detail-notes">
                  <span>Additional Remarks</span>
                  <p>
                    {selectedTransaction.transactionRemarks ||
                      selectedTransaction.remarks}
                  </p>
                </div>
              )}

            <div className="history-modal-actions">
              <button
                type="button"
                className="history-print-button"
                onClick={() => printTransaction(selectedTransaction)}
              >
                <FaFilePdf /> Print / Save PDF
              </button>

              {canReverseTransaction(selectedTransaction) && (
                <button
                  type="button"
                  className="history-print-button"
                  onClick={() => {
                    const transaction = selectedTransaction;
                    setSelectedTransaction(null);
                    openReversalModal(transaction);
                  }}
                  style={{ background: "#b42318" }}
                >
                  <FaUndo /> Reverse Transaction
                </button>
              )}

              <button
                type="button"
                className="history-clear-button"
                onClick={() => setSelectedTransaction(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRINT DOCUMENTS */}

      <div className="history-print-document">
        {documentMode === "transaction" && selectedTransaction && (
          <div className="print-paper">
            <div className="print-company-header">
              <h1>POOL CAPTAIN</h1>
              <p>Swimming Pool Equipment & Inventory Management</p>
              <h2>STOCK TRANSACTION DOCUMENT</h2>
            </div>

            <div className="print-document-meta">
              <div>
                <span>Transaction Number</span>
                <strong>
                  {selectedTransaction.transactionNumber}
                </strong>
              </div>

              <div>
                <span>Date</span>
                <strong>
                  {formatDate(selectedTransaction.transactionDate)}
                </strong>
              </div>

              <div>
                <span>Transaction Type</span>
                <strong>
                  {transactionLabel(selectedTransaction.transactionType)}
                </strong>
              </div>

              <div>
                <span>Status</span>
                <strong>
                  {selectedTransaction.status || "POSTED"}
                </strong>
              </div>

              <div>
                <span>Warehouse</span>
                <strong>
                  {selectedTransaction.warehouse?.name || "-"}
                </strong>
              </div>

              {(isTransfer(selectedTransaction) ||
                isTransferReversal(selectedTransaction)) && (
                  <>
                    <div>
                      <span>Source Warehouse</span>
                      <strong>
                        {getSourceWarehouse(selectedTransaction)}
                      </strong>
                    </div>

                    <div>
                      <span>Destination Warehouse</span>
                      <strong>
                        {getDestinationWarehouse(selectedTransaction)}
                      </strong>
                    </div>

                    <div>
                      <span>Transfer Reference</span>
                      <strong>
                        {getTransferReference(selectedTransaction)}
                      </strong>
                    </div>
                  </>
                )}

              <div>
                <span>Supplier</span>
                <strong>{getSupplierName(selectedTransaction)}</strong>
              </div>

              <div>
                <span>Supplier Contact</span>
                <strong>
                  {selectedTransaction.vendorContactPerson ||
                    selectedTransaction.vendor?.contactPerson ||
                    "-"}
                </strong>
              </div>

              <div>
                <span>Supplier Phone</span>
                <strong>
                  {selectedTransaction.vendorPhone ||
                    selectedTransaction.vendor?.phone ||
                    "-"}
                </strong>
              </div>

              <div>
                <span>Customer</span>
                <strong>{getClientName(selectedTransaction)}</strong>
              </div>

              <div>
                <span>Project / Site</span>
                <strong>{getProjectName(selectedTransaction)}</strong>
              </div>

              <div>
                <span>Reference Number</span>
                <strong>
                  {selectedTransaction.referenceNumber || "-"}
                </strong>
              </div>

              <div>
                <span>Purpose</span>
                <strong>{selectedTransaction.purpose || "-"}</strong>
              </div>
            </div>

            {selectedTransaction.reversalReason && (
              <div className="print-notes">
                <strong>Reversal Reason:</strong>
                <p>{selectedTransaction.reversalReason}</p>
              </div>
            )}

            {selectedTransaction.transactionType === "STOCK_OUT" && (
              <>
                <h3 className="print-section-title">
                  Receiver & Destination Details
                </h3>

                <div className="print-document-meta">
                  <div>
                    <span>Receiver Name</span>
                    <strong>
                      {selectedTransaction.receiverName || "-"}
                    </strong>
                  </div>

                  <div>
                    <span>Receiver Phone</span>
                    <strong>
                      {selectedTransaction.receiverPhone || "-"}
                    </strong>
                  </div>

                  <div>
                    <span>Issued To</span>
                    <strong>{selectedTransaction.issuedTo || "-"}</strong>
                  </div>

                  <div>
                    <span>Delivery Notes</span>
                    <strong>
                      {selectedTransaction.deliveryNotes || "-"}
                    </strong>
                  </div>

                  <div>
                    <span>Destination / Site Address</span>
                    <strong>
                      {selectedTransaction.destinationAddress ||
                        selectedTransaction.siteAddress ||
                        "-"}
                    </strong>
                  </div>
                </div>
              </>
            )}

            <h3 className="print-section-title">Product Details</h3>

            <table className="print-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Product Description</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th>Quantity</th>
                  <th>Unit</th>
                  <th>Product Remarks</th>
                </tr>
              </thead>

              <tbody>
                {(selectedTransaction.items || []).map((item, index) => (
                  <tr key={item._id || index}>
                    <td>{index + 1}</td>
                    <td>{item.product?.name || "Product"}</td>
                    <td>{item.product?.sku || "-"}</td>
                    <td>{item.product?.category?.name || "-"}</td>
                    <td>{quantity(item.quantity)}</td>
                    <td>{item.product?.unit || "PCS"}</td>
                    <td>{item.remarks || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="print-grand-total">
              <span>Total Products</span>
              <strong>
                {(selectedTransaction.items || []).length}
              </strong>
              <span>Total Quantity</span>
              <strong>
                {quantity(selectedTransaction.totalQuantity)}
              </strong>
            </div>

            <div className="print-notes">
              <strong>Purpose:</strong>
              <p>{selectedTransaction.purpose || "-"}</p>

              <strong>Additional Remarks:</strong>
              <p>
                {selectedTransaction.transactionRemarks ||
                  selectedTransaction.remarks ||
                  "-"}
              </p>
            </div>

            <div className="print-signatures">
              <div>Prepared By</div>
              <div>Checked By</div>
              <div>Received By</div>
              <div>Authorized Signature</div>
            </div>

            <div className="print-footer">
              Pool Captain — Inventory Transaction Record
            </div>
          </div>
        )}

        {/* STOCK STATEMENT */}

        {documentMode === "category" && (
          <div className="print-paper">
            <div className="print-company-header">
              <h1>POOL CAPTAIN</h1>
              <p>Swimming Pool Equipment & Inventory Management</p>
              <h2>STOCK STATEMENT</h2>
            </div>

            <div className="print-statement-info">
              <div>
                <span>Category</span>
                <strong>{selectedCategoryName}</strong>
              </div>

              <div>
                <span>Product</span>
                <strong>{selectedProductName}</strong>
              </div>

              <div>
                <span>Warehouse Filter</span>
                <strong>
                  {warehouse
                    ? data.warehouses.find(
                      (item) => getId(item._id) === warehouse
                    )?.name || "-"
                    : "All Warehouses"}
                </strong>
              </div>

              <div>
                <span>From Date</span>
                <strong>{dateFrom || "Beginning"}</strong>
              </div>

              <div>
                <span>To Date</span>
                <strong>{dateTo || "Current"}</strong>
              </div>

              <div>
                <span>Generated On</span>
                <strong>{formatDate(new Date())}</strong>
              </div>
            </div>

            <h3 className="print-section-title">
              Category-Wise Stock Summary
            </h3>

            <table className="print-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Total Products</th>
                  <th>Total Received</th>
                  <th>Total Issued</th>
                  <th>Reversal In</th>
                  <th>Reversal Out</th>
                  <th>Current Stock</th>
                </tr>
              </thead>

              <tbody>
                {data.categorySummary.map((item, index) => (
                  <tr key={item.categoryId || item._id || index}>
                    <td>
                      {item.categoryName ||
                        item.name ||
                        item.category ||
                        "-"}
                    </td>
                    <td>{quantity(item.totalProducts)}</td>
                    <td>{quantity(item.totalReceived)}</td>
                    <td>{quantity(item.totalIssued)}</td>
                    <td>{quantity(item.totalReversalIn)}</td>
                    <td>{quantity(item.totalReversalOut)}</td>
                    <td>{quantity(item.currentStock)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h3 className="print-section-title">
              Product-Wise Stock Summary
            </h3>

            <table className="print-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Brand</th>
                  <th>Series</th>
                  <th>Category</th>
                  <th>Received</th>
                  <th>Issued</th>
                  <th>Reversal In</th>
                  <th>Reversal Out</th>
                  <th>Adjustment Increased</th>
                  <th>Adjustment Decreased</th>
                  <th>Current Stock</th>
                </tr>
              </thead>

              <tbody>
                {data.productStockSummary.map((item, index) => (
                  <tr key={item.productId || item._id || index}>
                    <td>{getProductName(item)}</td>
                    <td>{item.sku || item.product?.sku || "-"}</td>
                    <td>{getProductBrand(item)}</td>
                    <td>{getProductSeries(item)}</td>
                    <td>{getProductCategory(item)}</td>
                    <td>{quantity(item.totalReceived)}</td>
                    <td>{quantity(item.totalIssued)}</td>
                    <td>{quantity(item.totalReversalIn)}</td>
                    <td>{quantity(item.totalReversalOut)}</td>
                    <td>{quantity(item.totalAdjustmentIn)}</td>
                    <td>{quantity(item.totalAdjustmentOut)}</td>
                    <td>{quantity(getProductStock(item))}</td>
                  </tr>
                ))}

                {data.productStockSummary.length === 0 && (
                  <tr>
                    <td colSpan="8">No product records found.</td>
                  </tr>
                )}
              </tbody>
            </table>

            <h3 className="print-section-title">
              Detailed Product Movement
            </h3>

            <table className="print-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Transaction No.</th>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Warehouse</th>
                  <th>Movement</th>
                  <th>Received</th>
                  <th>Issued</th>
                  <th>Reversal In</th>
                  <th>Reversal Out</th>
                  <th>Running Balance</th>
                  <th>Transfer Reference</th>
                </tr>
              </thead>

              <tbody>
                {data.ledger.map((row, index) => (
                  <tr
                    key={`${row.transactionId}-${row.productId}-${index}`}
                  >
                    <td>{formatDate(row.transactionDate)}</td>
                    <td>{row.transactionNumber}</td>
                    <td>{row.productName}</td>
                    <td>{row.sku}</td>
                    <td>{getWarehouseName(row.warehouse)}</td>
                    <td>
                      {Number(row.transferOut || 0) > 0
                        ? "Transfer Out"
                        : Number(row.transferIn || 0) > 0
                          ? "Transfer In"
                          : transactionLabel(row.transactionType)}
                    </td>
                    <td>
                      {row.received > 0
                        ? `${quantity(row.received)} ${row.unit}`
                        : "-"}
                    </td>
                    <td>
                      {row.issued > 0
                        ? `${quantity(row.issued)} ${row.unit}`
                        : "-"}
                    </td>
                    <td>
                      {Number(row.reversalIn || 0) > 0
                        ? `${quantity(row.reversalIn)} ${row.unit}`
                        : "-"}
                    </td>
                    <td>
                      {Number(row.reversalOut || 0) > 0
                        ? `${quantity(row.reversalOut)} ${row.unit}`
                        : "-"}
                    </td>
                    <td>
                      {quantity(row.balance)} {row.unit}
                    </td>
                    <td>
                      {row.transferReference ||
                        row.referenceNumber ||
                        "-"}
                    </td>
                  </tr>
                ))}

                {data.ledger.length === 0 && (
                  <tr>
                    <td colSpan="10">No stock movement records found.</td>
                  </tr>
                )}
              </tbody>
            </table>

            <div className="print-footer">
              Pool Captain — Stock Statement
            </div>
          </div>
        )}
      </div>
    </div>
  );
}