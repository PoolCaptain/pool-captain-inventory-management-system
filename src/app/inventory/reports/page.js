"use client";

import { useEffect, useMemo, useState } from "react";

import {
  FaChartBar,
  FaBoxes,
  FaWarehouse,
  FaBoxOpen,
  FaArrowDown,
  FaArrowUp,
  FaExclamationTriangle,
  FaMoneyBillWave,
  FaUsers,
  FaProjectDiagram,
  FaExchangeAlt,
  FaSearch,
  FaSync,
  FaDownload,
  FaPrint,
  FaFileAlt,
  FaTimes,
} from "react-icons/fa";

import "./reports.css";

const reportOptions = [
  {
    id: "summary",
    title: "Stock Summary",
    description: "Overview of your entire inventory.",
    icon: FaChartBar,
  },
  {
    id: "current-stock",
    title: "Current Stock",
    description: "Product-wise available inventory.",
    icon: FaBoxes,
  },
  {
    id: "low-stock",
    title: "Low Stock",
    description: "Products that need replenishment.",
    icon: FaExclamationTriangle,
  },
  {
    id: "stock-in",
    title: "Stock In",
    description: "Received stock and returned items.",
    icon: FaArrowDown,
  },
  {
    id: "stock-out",
    title: "Stock Out",
    description: "Issued stock and delivered items.",
    icon: FaArrowUp,
  },
  {
    id: "movements",
    title: "Stock Movement",
    description: "Complete stock transaction history.",
    icon: FaExchangeAlt,
  },
  {
    id: "warehouses",
    title: "Warehouse Report",
    description: "Warehouse-wise stock distribution.",
    icon: FaWarehouse,
  },
  {
    id: "clients",
    title: "Client Report",
    description: "Stock issued against each client.",
    icon: FaUsers,
  },
  {
    id: "projects",
    title: "Project Report",
    description: "Materials issued against projects.",
    icon: FaProjectDiagram,
  },
  {
    id: "valuation",
    title: "Stock Valuation",
    description: "Inventory value based on purchase prices.",
    icon: FaMoneyBillWave,
  },
];

const initialFilters = {
  search: "",
  category: "",
  brand: "",
  product: "",
  warehouse: "",
  client: "",
  project: "",
  from: "",
  to: "",
};

function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-PK", {
    maximumFractionDigits: 2,
  });
}

function formatCurrency(value) {
  return `Rs. ${formatNumber(value)}`;
}

function formatDate(value) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("en-GB");
}

function getProductName(product) {
  return product?.name || "-";
}

function getTransactionNumber(item) {
  return (
    item?.transaction?.transactionNumber ||
    item?.transactionNumber ||
    "-"
  );
}

function getTransactionDate(item) {
  return (
    item?.transaction?.transactionDate ||
    item?.transactionDate ||
    null
  );
}

function getTransactionType(item) {
  return (
    item?.transaction?.transactionType ||
    item?.transactionType ||
    "-"
  );
}

export default function ReportsPage() {
  const [selectedReport, setSelectedReport] = useState("summary");

  const [summary, setSummary] = useState(null);
  const [reportData, setReportData] = useState([]);

  const [filters, setFilters] = useState(initialFilters);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [showFilters, setShowFilters] = useState(false);

  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);

  const activeReport = reportOptions.find(
    (item) => item.id === selectedReport
  );

  // --------------------------------------------------
  // LOAD FILTER OPTIONS
  // --------------------------------------------------

  async function loadFilterOptions() {
    try {
      const endpoints = [
        { key: "categories", url: "/api/inventory/categories" },
        { key: "brands", url: "/api/inventory/brands" },
        { key: "products", url: "/api/inventory/products" },
        { key: "warehouses", url: "/api/inventory/warehouses" },
        { key: "clients", url: "/api/inventory/clients" },
        { key: "projects", url: "/api/inventory/projects" },
      ];

      const results = await Promise.all(
        endpoints.map(async (endpoint) => {
          try {
            const response = await fetch(endpoint.url);
            const result = await response.json();

            return {
              key: endpoint.key,
              data: result,
            };
          } catch {
            return {
              key: endpoint.key,
              data: {},
            };
          }
        })
      );

      results.forEach(({ key, data }) => {
        const list =
          data.categories ||
          data.brands ||
          data.products ||
          data.warehouses ||
          data.clients ||
          data.projects ||
          [];

        switch (key) {
          case "categories":
            setCategories(list);
            break;
          case "brands":
            setBrands(list);
            break;
          case "products":
            setProducts(list);
            break;
          case "warehouses":
            setWarehouses(list);
            break;
          case "clients":
            setClients(list);
            break;
          case "projects":
            setProjects(list);
            break;
          default:
            break;
        }
      });
    } catch (err) {
      console.error("Report filter loading error:", err);
    }
  }

  // --------------------------------------------------
  // LOAD REPORT
  // --------------------------------------------------

  async function loadReport() {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();

      params.set("report", selectedReport);

      Object.entries(filters).forEach(([key, value]) => {
        if (value) {
          params.set(key, value);
        }
      });

      const response = await fetch(
        `/api/inventory/reports?${params.toString()}`
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load report."
        );
      }

      if (selectedReport === "summary") {
        setSummary(result.data || {});
        setReportData([]);
      } else {
        setReportData(Array.isArray(result.data) ? result.data : []);
      }
    } catch (err) {
      setError(err.message);
      setReportData([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadFilterOptions();
  }, []);

  useEffect(() => {
    loadReport();
  }, [selectedReport]);

  // --------------------------------------------------
  // FILTER HANDLING
  // --------------------------------------------------

  function updateFilter(name, value) {
    setFilters((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function applyFilters() {
    loadReport();
  }

  function resetFilters() {
    setFilters(initialFilters);

    setTimeout(() => {
      const params = new URLSearchParams();

      params.set("report", selectedReport);

      fetch(`/api/inventory/reports?${params.toString()}`)
        .then((response) => response.json())
        .then((result) => {
          if (!result.success) {
            throw new Error(result.message);
          }

          if (selectedReport === "summary") {
            setSummary(result.data || {});
            setReportData([]);
          } else {
            setReportData(
              Array.isArray(result.data) ? result.data : []
            );
          }
        })
        .catch((err) => setError(err.message));
    }, 0);
  }

  // --------------------------------------------------
  // SUMMARY CARDS
  // --------------------------------------------------

  const summaryCards = useMemo(() => {
    if (!summary) return [];

    return [
      {
        title: "Total Products",
        value: formatNumber(summary.totalProducts),
        icon: FaBoxes,
        color: "blue",
      },
      {
        title: "Total Quantity",
        value: formatNumber(summary.totalQuantity),
        icon: FaBoxOpen,
        color: "purple",
      },
      {
        title: "Available Stock",
        value: formatNumber(summary.totalAvailable),
        icon: FaWarehouse,
        color: "green",
      },
      {
        title: "Reserved Stock",
        value: formatNumber(summary.totalReserved),
        icon: FaExchangeAlt,
        color: "orange",
      },
      {
        title: "Stock In",
        value: formatNumber(summary.totalStockIn),
        icon: FaArrowDown,
        color: "green",
      },
      {
        title: "Stock Out",
        value: formatNumber(summary.totalStockOut),
        icon: FaArrowUp,
        color: "red",
      },
      {
        title: "Low Stock Items",
        value: formatNumber(summary.lowStockCount),
        icon: FaExclamationTriangle,
        color: "orange",
      },
      {
        title: "Stock Valuation",
        value: formatCurrency(summary.totalStockValue),
        icon: FaMoneyBillWave,
        color: "blue",
      },
    ];
  }, [summary]);

  // --------------------------------------------------
  // CSV EXPORT
  // --------------------------------------------------

  function exportCSV() {
    const rows = getExportRows();

    if (!rows.length) {
      alert("There is no report data to export.");
      return;
    }

    const headers = Object.keys(rows[0]);

    const escapeCSV = (value) => {
      const text =
        value === null || value === undefined
          ? ""
          : String(value);

      return `"${text.replace(/"/g, '""')}"`;
    };

    const csv = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) =>
        headers.map((header) => escapeCSV(row[header])).join(",")
      ),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `${selectedReport}-report.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  }

  function getExportRows() {
    if (selectedReport === "summary") {
      return summary
        ? [
            {
              "Total Products": summary.totalProducts,
              "Total Warehouses": summary.totalWarehouses,
              "Total Quantity": summary.totalQuantity,
              "Reserved Stock": summary.totalReserved,
              "Available Stock": summary.totalAvailable,
              "Stock In": summary.totalStockIn,
              "Stock Out": summary.totalStockOut,
              "Low Stock": summary.lowStockCount,
              "Stock Value": summary.totalStockValue,
              "Transactions": summary.totalTransactions,
            },
          ]
        : [];
    }

    return reportData.map((item) => {
      if (item.product && item.transaction) {
        return {
          "Transaction Number": getTransactionNumber(item),
          "Transaction Date": formatDate(getTransactionDate(item)),
          "Transaction Type": getTransactionType(item),
          "Product": getProductName(item.product),
          "SKU": item.product?.sku || "",
          "Category": item.product?.category?.name || "",
          "Brand": item.product?.brand?.name || "",
          "Series": item.product?.series?.name || "",
          "Quantity": item.quantity,
          "Unit Price": item.unitPrice,
          "Total": item.total,
          "Warehouse": item.transaction?.warehouse?.name || "",
          "Client": item.transaction?.client?.name || "",
          "Project": item.transaction?.project?.projectName || "",
        };
      }

      if (item.product) {
        return {
          Product: item.product.name,
          SKU: item.product.sku,
          Category: item.product.category?.name || "",
          Brand: item.product.brand?.name || "",
          Series: item.product.series?.name || "",
          Quantity: item.quantity,
          Reserved: item.reservedQuantity,
          Available: item.availableQuantity,
          "Purchase Price": item.product.purchasePrice,
          "Stock Value": item.stockValue,
        };
      }

      return {
        Name:
          item.warehouse?.name ||
          item.client?.name ||
          item.project?.projectName ||
          "",
        Quantity: item.quantity,
        "Reserved Quantity": item.reservedQuantity,
        "Available Quantity": item.availableQuantity,
        "Stock Value": item.stockValue,
        "Total Amount": item.totalAmount,
      };
    });
  }

  // --------------------------------------------------
  // REPORT TABLE
  // --------------------------------------------------

  function renderTable() {
    if (selectedReport === "current-stock") {
      return (
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Category</th>
              <th>Brand</th>
              <th>Series</th>
              <th>Quantity</th>
              <th>Reserved</th>
              <th>Available</th>
            </tr>
          </thead>

          <tbody>
            {reportData.map((item, index) => (
              <tr key={index}>
                <td>{item.product?.name || "-"}</td>
                <td>{item.product?.sku || "-"}</td>
                <td>{item.product?.category?.name || "-"}</td>
                <td>{item.product?.brand?.name || "-"}</td>
                <td>{item.product?.series?.name || "-"}</td>
                <td>{formatNumber(item.quantity)}</td>
                <td>{formatNumber(item.reservedQuantity)}</td>
                <td className="report-highlight">
                  {formatNumber(item.availableQuantity)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    }

    if (selectedReport === "low-stock") {
      return (
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Category</th>
              <th>Brand</th>
              <th>Current Stock</th>
              <th>Reserved</th>
              <th>Available</th>
              <th>Minimum Stock</th>
            </tr>
          </thead>

          <tbody>
            {reportData.map((item, index) => (
              <tr key={index}>
                <td>{item.product?.name || "-"}</td>
                <td>{item.product?.sku || "-"}</td>
                <td>{item.product?.category?.name || "-"}</td>
                <td>{item.product?.brand?.name || "-"}</td>
                <td>{formatNumber(item.quantity)}</td>
                <td>{formatNumber(item.reservedQuantity)}</td>
                <td className="report-danger">
                  {formatNumber(item.availableQuantity)}
                </td>
                <td>{formatNumber(item.product?.minimumStock)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    }

    if (
      ["stock-in", "stock-out", "movements"].includes(selectedReport)
    ) {
      return (
        <table>
          <thead>
            <tr>
              <th>Transaction No.</th>
              <th>Date</th>
              <th>Type</th>
              <th>Product</th>
              <th>SKU</th>
              <th>Brand</th>
              <th>Quantity</th>
              <th>Unit Price</th>
              <th>Total</th>
              <th>Warehouse</th>
              <th>Client</th>
              <th>Project</th>
            </tr>
          </thead>

          <tbody>
            {reportData.map((item, index) => (
              <tr key={index}>
                <td>{getTransactionNumber(item)}</td>
                <td>{formatDate(getTransactionDate(item))}</td>
                <td>
                  <span className="report-type-badge">
                    {getTransactionType(item)}
                  </span>
                </td>
                <td>{item.product?.name || "-"}</td>
                <td>{item.product?.sku || "-"}</td>
                <td>{item.product?.brand?.name || "-"}</td>
                <td>{formatNumber(item.quantity)}</td>
                <td>{formatCurrency(item.unitPrice)}</td>
                <td>{formatCurrency(item.total)}</td>
                <td>{item.transaction?.warehouse?.name || "-"}</td>
                <td>{item.transaction?.client?.name || "-"}</td>
                <td>
                  {item.transaction?.project?.projectName || "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    }

    if (selectedReport === "warehouses") {
      return (
        <table>
          <thead>
            <tr>
              <th>Warehouse</th>
              <th>Code</th>
              <th>City</th>
              <th>Products</th>
              <th>Quantity</th>
              <th>Reserved</th>
              <th>Available</th>
              <th>Stock Value</th>
            </tr>
          </thead>

          <tbody>
            {reportData.map((item, index) => (
              <tr key={index}>
                <td>{item.warehouse?.name || "-"}</td>
                <td>{item.warehouse?.code || "-"}</td>
                <td>{item.warehouse?.city || "-"}</td>
                <td>{formatNumber(item.totalProducts)}</td>
                <td>{formatNumber(item.quantity)}</td>
                <td>{formatNumber(item.reservedQuantity)}</td>
                <td>{formatNumber(item.availableQuantity)}</td>
                <td>{formatCurrency(item.stockValue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    }

    if (selectedReport === "valuation") {
      return (
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Category</th>
              <th>Brand</th>
              <th>Quantity</th>
              <th>Purchase Price</th>
              <th>Stock Value</th>
            </tr>
          </thead>

          <tbody>
            {reportData.map((item, index) => (
              <tr key={index}>
                <td>{item.product?.name || "-"}</td>
                <td>{item.product?.sku || "-"}</td>
                <td>{item.product?.category?.name || "-"}</td>
                <td>{item.product?.brand?.name || "-"}</td>
                <td>{formatNumber(item.quantity)}</td>
                <td>{formatCurrency(item.purchasePrice)}</td>
                <td>{formatCurrency(item.stockValue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    }

    if (selectedReport === "clients") {
      return (
        <table>
          <thead>
            <tr>
              <th>Client</th>
              <th>Client Code</th>
              <th>Products Issued</th>
              <th>Total Quantity</th>
              <th>Total Amount</th>
            </tr>
          </thead>

          <tbody>
            {reportData.map((item, index) => (
              <tr key={index}>
                <td>{item.client?.name || "-"}</td>
                <td>{item.client?.clientCode || "-"}</td>
                <td>{item.products?.length || 0}</td>
                <td>{formatNumber(item.totalQuantity)}</td>
                <td>{formatCurrency(item.totalAmount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    }

    if (selectedReport === "projects") {
      return (
        <table>
          <thead>
            <tr>
              <th>Project</th>
              <th>Project Code</th>
              <th>Client</th>
              <th>Products Issued</th>
              <th>Total Quantity</th>
              <th>Total Amount</th>
            </tr>
          </thead>

          <tbody>
            {reportData.map((item, index) => (
              <tr key={index}>
                <td>{item.project?.projectName || "-"}</td>
                <td>{item.project?.projectCode || "-"}</td>
                <td>{item.client?.name || "-"}</td>
                <td>{item.products?.length || 0}</td>
                <td>{formatNumber(item.totalQuantity)}</td>
                <td>{formatCurrency(item.totalAmount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    }

    return null;
  }

  // --------------------------------------------------
  // PAGE
  // --------------------------------------------------

  return (
    <div className="reports-page">
      <div className="reports-header">
        <div>
          <div className="reports-breadcrumb">
            Inventory <span>/</span> Reports
          </div>

          <h1>Inventory Reports</h1>

          <p>
            Monitor stock levels, transactions, warehouse activity
            and inventory valuation.
          </p>
        </div>

        <div className="reports-header-actions">
          <button
            className="reports-btn reports-btn-light"
            onClick={loadReport}
            disabled={loading}
          >
            <FaSync className={loading ? "reports-spinning" : ""} />
            Refresh
          </button>

          <button
            className="reports-btn reports-btn-light"
            onClick={() => window.print()}
          >
            <FaPrint />
            Print
          </button>

          <button
            className="reports-btn reports-btn-primary"
            onClick={exportCSV}
          >
            <FaDownload />
            Export CSV
          </button>
        </div>
      </div>

      {/* SUMMARY CARDS */}

      {selectedReport === "summary" && (
        <section className="reports-summary-section">
          <div className="reports-section-heading">
            <div>
              <h2>Inventory Overview</h2>
              <p>Current inventory position and stock activity.</p>
            </div>
          </div>

          <div className="reports-summary-grid">
            {summaryCards.map((card) => {
              const Icon = card.icon;

              return (
                <div
                  className="reports-summary-card"
                  key={card.title}
                >
                  <div className={`reports-card-icon ${card.color}`}>
                    <Icon />
                  </div>

                  <div>
                    <span>{card.title}</span>
                    <strong>{card.value}</strong>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* REPORT CATEGORIES */}

      <section className="reports-categories-section">
        <div className="reports-section-heading">
          <div>
            <h2>Reports Centre</h2>
            <p>Select a report to view detailed information.</p>
          </div>
        </div>

        <div className="reports-category-grid">
          {reportOptions.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                className={`reports-category-card ${
                  selectedReport === item.id ? "active" : ""
                }`}
                onClick={() => setSelectedReport(item.id)}
              >
                <div className="reports-category-icon">
                  <Icon />
                </div>

                <div className="reports-category-content">
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>

                <span className="reports-category-arrow">→</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* REPORT FILTERS */}

      <section className="reports-data-section">
        <div className="reports-data-header">
          <div>
            <h2>{activeReport?.title}</h2>
            <p>{activeReport?.description}</p>
          </div>

          <button
            className="reports-btn reports-btn-light"
            onClick={() => setShowFilters(!showFilters)}
          >
            <FaSearch />
            {showFilters ? "Hide Filters" : "Filters"}
          </button>
        </div>

        {showFilters && (
          <div className="reports-filters">
            <div className="reports-filter-field">
              <label>Search</label>
              <input
                type="text"
                placeholder="Search product, SKU..."
                value={filters.search}
                onChange={(e) =>
                  updateFilter("search", e.target.value)
                }
              />
            </div>

            <div className="reports-filter-field">
              <label>Category</label>
              <select
                value={filters.category}
                onChange={(e) =>
                  updateFilter("category", e.target.value)
                }
              >
                <option value="">All Categories</option>
                {categories.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="reports-filter-field">
              <label>Brand</label>
              <select
                value={filters.brand}
                onChange={(e) =>
                  updateFilter("brand", e.target.value)
                }
              >
                <option value="">All Brands</option>
                {brands.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="reports-filter-field">
              <label>Product</label>
              <select
                value={filters.product}
                onChange={(e) =>
                  updateFilter("product", e.target.value)
                }
              >
                <option value="">All Products</option>
                {products.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.name} ({item.sku})
                  </option>
                ))}
              </select>
            </div>

            <div className="reports-filter-field">
              <label>Warehouse</label>
              <select
                value={filters.warehouse}
                onChange={(e) =>
                  updateFilter("warehouse", e.target.value)
                }
              >
                <option value="">All Warehouses</option>
                {warehouses.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="reports-filter-field">
              <label>Client</label>
              <select
                value={filters.client}
                onChange={(e) =>
                  updateFilter("client", e.target.value)
                }
              >
                <option value="">All Clients</option>
                {clients.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="reports-filter-field">
              <label>Project</label>
              <select
                value={filters.project}
                onChange={(e) =>
                  updateFilter("project", e.target.value)
                }
              >
                <option value="">All Projects</option>
                {projects.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.projectName}
                  </option>
                ))}
              </select>
            </div>

            <div className="reports-filter-field">
              <label>From Date</label>
              <input
                type="date"
                value={filters.from}
                onChange={(e) =>
                  updateFilter("from", e.target.value)
                }
              />
            </div>

            <div className="reports-filter-field">
              <label>To Date</label>
              <input
                type="date"
                value={filters.to}
                onChange={(e) =>
                  updateFilter("to", e.target.value)
                }
              />
            </div>

            <div className="reports-filter-actions">
              <button
                className="reports-btn reports-btn-primary"
                onClick={applyFilters}
              >
                Apply Filters
              </button>

              <button
                className="reports-btn reports-btn-light"
                onClick={resetFilters}
              >
                <FaTimes />
                Reset
              </button>
            </div>
          </div>
        )}

        {/* REPORT TABLE */}

        <div className="reports-table-container">
          {loading ? (
            <div className="reports-loading">
              <FaSync className="reports-spinning" />
              <span>Generating report...</span>
            </div>
          ) : error ? (
            <div className="reports-error">
              <FaExclamationTriangle />
              <p>{error}</p>

              <button
                className="reports-btn reports-btn-light"
                onClick={loadReport}
              >
                Try Again
              </button>
            </div>
          ) : selectedReport === "summary" ? (
            <div className="reports-summary-note">
              <FaFileAlt />
              <div>
                <strong>Inventory Summary</strong>
                <p>
                  Select another report above to view detailed
                  product, transaction, client or project records.
                </p>
              </div>
            </div>
          ) : reportData.length === 0 ? (
            <div className="reports-empty">
              <FaFileAlt />
              <h3>No Records Found</h3>
              <p>
                There is no data available for this report with
                the selected filters.
              </p>
            </div>
          ) : (
            <div className="reports-table-scroll">
              {renderTable()}
            </div>
          )}
        </div>

        {!loading && !error && selectedReport !== "summary" && (
          <div className="reports-table-footer">
            Showing {reportData.length} record(s)
          </div>
        )}
      </section>
    </div>
  );
}