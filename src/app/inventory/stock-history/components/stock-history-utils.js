import {
  FaExchangeAlt,
} from "react-icons/fa";

export const quantity = (value) =>
  Number(value || 0).toLocaleString("en-PK", {
    maximumFractionDigits: 3,
  });

export const formatDate = (date) => {
  if (!date) return "-";

  return new Date(date).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const transactionLabel = (type) => {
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

export const getId = (value) => {
  if (!value) return "";

  if (typeof value === "object") {
    return String(value._id || value.id || "");
  }

  return String(value);
};

export const getWarehouseName = (value) => {
  if (!value) return "-";

  if (typeof value === "object") {
    return value.name || value.code || "-";
  }

  return String(value);
};

export const getSupplierName = (transaction) =>
  transaction.vendorName ||
  transaction.vendor?.companyName ||
  transaction.vendor?.name ||
  "-";

export const getClientName = (transaction) =>
  transaction.clientName ||
  transaction.client?.companyName ||
  transaction.client?.name ||
  "-";

export const getProjectName = (transaction) =>
  transaction.projectName ||
  transaction.project?.projectName ||
  transaction.project?.name ||
  transaction.project?.siteName ||
  "-";

export const getReceiverName = (transaction) =>
  transaction.receiverName || "-";

export const getReceiverPhone = (transaction) =>
  transaction.receiverPhone || "-";

export const getSiteAddress = (transaction) =>
  transaction.destinationAddress ||
  transaction.siteAddress ||
  transaction.project?.address ||
  "-";

export const getTransactionParty = (transaction) => {
  if (transaction.transactionType === "STOCK_IN") {
    return getSupplierName(transaction);
  }

  return getClientName(transaction) !== "-"
    ? getClientName(transaction)
    : getProjectName(transaction) !== "-"
      ? getProjectName(transaction)
      : transaction.issuedTo || "-";
};

export const getTransactionSortValues = (transaction) => {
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

export const getProductName = (item) =>
  item.productName ||
  item.name ||
  item.product?.name ||
  "-";

export const getProductBrand = (item) =>
  item.brandName ||
  item.brand?.name ||
  (typeof item.brand === "string" ? item.brand : "") ||
  "-";

export const getProductSeries = (item) =>
  item.seriesName ||
  item.series?.name ||
  (typeof item.series === "string" ? item.series : "") ||
  "-";

export const getProductCategory = (item) =>
  item?.categoryName ||
  item?.category?.name ||
  (typeof item?.category === "string" ? item.category : "") ||
  "-";

export const getProductUnit = (item) =>
  item.unit || item.product?.unit || "PCS";

export const getProductStock = (item) =>
  Number(item.currentStock ?? item.stock ?? 0);

export const isTransfer = (transaction) =>
  transaction?.transactionType === "WAREHOUSE_TRANSFER";

export const isTransferReversal = (transaction) =>
  transaction?.transactionType === "REVERSAL" &&
  transaction?.reversalOf?.transactionType === "WAREHOUSE_TRANSFER";

export const canReverseTransaction = (transaction) =>
  transaction.status === "POSTED" &&
  ["STOCK_IN", "STOCK_OUT", "WAREHOUSE_TRANSFER"].includes(
    transaction.transactionType
  );

export const getSourceWarehouse = (transaction) =>
  transaction?.sourceWarehouseName ||
  transaction?.warehouse?.name ||
  "-";

export const getDestinationWarehouse = (transaction) =>
  transaction?.destinationWarehouseName ||
  transaction?.destinationWarehouse?.name ||
  "-";

export const getTransferReference = (transaction) =>
  transaction?.transferReference ||
  transaction?.reversalOf?.transferReference ||
  transaction?.referenceNumber ||
  "-";

export function MovementBadge({ row }) {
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
