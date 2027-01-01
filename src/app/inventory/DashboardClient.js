"use client";

import { useState } from "react";

import {
  FaBoxOpen,
  FaLayerGroup,
  FaMoneyBillWave,
  FaArrowDown,
  FaArrowUp,
  FaExclamationTriangle,
  FaSwimmingPool,
  FaFilter,
  FaBroom,
  FaTools,
  FaFire,
  FaCloud,
  FaHotTub,
  FaArrowRight,
  FaClock,
  FaSyncAlt,
} from "react-icons/fa";

const categoryIcons = {
  pumps: FaSwimmingPool,
  filters: FaFilter,
  "cleaning-accessories": FaBroom,
  "pool-equipment": FaTools,
  "pool-heaters": FaFire,
  "steam-units": FaCloud,
  "sauna-units": FaHotTub,
};

const defaultIcon = FaLayerGroup;

function formatCurrency(value) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function formatNumber(value) {
  return new Intl.NumberFormat("en-PK").format(
    Number(value || 0)
  );
}

function formatDate(value) {
  if (!value) return "-";

  return new Date(value).toLocaleString("en-PK", {
    timeZone: "Asia/Karachi",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getTransactionLabel(type) {
  switch (type) {
    case "STOCK_IN":
      return "Stock In";
    case "STOCK_OUT":
      return "Stock Out";
    case "RETURN":
      return "Return";
    case "ADJUSTMENT":
      return "Adjustment";
    case "REVERSAL":
      return "Reversal";
    default:
      return type || "-";
  }
}

function getStatusStyle(status, transactionType) {
  if (status === "REVERSED") {
    return {
      background: "#fff1f0",
      color: "#c0392b",
      border: "1px solid #f5b7b1",
    };
  }

  if (transactionType === "REVERSAL") {
    return {
      background: "#f3e8ff",
      color: "#7e22ce",
      border: "1px solid #d8b4fe",
    };
  }

  if (status === "POSTED") {
    return {
      background: "#e8f8ef",
      color: "#16834a",
      border: "1px solid #b7ebc9",
    };
  }

  return {
    background: "#f1f5f9",
    color: "#475569",
    border: "1px solid #cbd5e1",
  };
}

function getTransactionTypeStyle(type) {
  if (type === "STOCK_IN" || type === "RETURN") {
    return {
      background: "#e8f8ef",
      color: "#16834a",
    };
  }

  if (type === "STOCK_OUT") {
    return {
      background: "#fff1f0",
      color: "#c0392b",
    };
  }

  if (type === "REVERSAL") {
    return {
      background: "#f3e8ff",
      color: "#7e22ce",
    };
  }

  if (type === "ADJUSTMENT") {
    return {
      background: "#fff7ed",
      color: "#c2410c",
    };
  }

  return {
    background: "#f1f5f9",
    color: "#475569",
  };
}

export default function DashboardClient({ initialDashboard }) {
  const [dashboard, setDashboard] = useState(initialDashboard);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  async function loadDashboard() {
    if (refreshing) return;

    try {
      setRefreshing(true);
      setError("");

      const response = await fetch(
        "/api/inventory/dashboard",
        {
          method: "GET",
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to refresh dashboard."
        );
      }

      setDashboard(data);
    } catch (err) {
      console.error("DASHBOARD REFRESH ERROR:", err);

      setError(
        err.message || "Unable to refresh dashboard."
      );
    } finally {
      setRefreshing(false);
    }
  }

  const statistics = [
    {
      title: "Total Products",
      value: formatNumber(
        dashboard.statistics.totalProducts
      ),
      description: "Registered product models",
      icon: FaBoxOpen,
      color: "blue",
    },
    {
      title: "Categories",
      value: formatNumber(
        dashboard.statistics.totalCategories
      ),
      description: "Main and subcategories",
      icon: FaLayerGroup,
      color: "purple",
    },
    {
      title: "Inventory Value",
      value: formatCurrency(
        dashboard.statistics.inventoryValue
      ),
      description: "Total purchase value",
      icon: FaMoneyBillWave,
      color: "green",
    },
    {
      title: "Low Stock Items",
      value: formatNumber(
        dashboard.statistics.lowStockItems
      ),
      description: "Products requiring attention",
      icon: FaExclamationTriangle,
      color: "orange",
    },
  ];

  const categories = dashboard.categories || [];

  const recentMovements =
    dashboard.recentMovements || [];

  const movements = dashboard.movements || {
    todayStockIn: 0,
    todayStockOut: 0,
  };

  return (
    <div className="inventory-dashboard">

      {/* PAGE TITLE */}

      <div className="inventory-page-title">
        <div>
          <span className="inventory-breadcrumb">
            Pool Captain / Inventory
          </span>

          <h1>Dashboard</h1>

          <p>
            Monitor your inventory, products and stock movements.
          </p>
        </div>

        <div
          className="dashboard-date"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <FaClock />
          Inventory Overview

          <button
            type="button"
            onClick={loadDashboard}
            disabled={refreshing}
            aria-label="Refresh dashboard"
            title="Refresh dashboard"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "7px",
              padding: "8px 12px",
              border: "1px solid #dbe3eb",
              borderRadius: "7px",
              background: "#fff",
              color: "#334155",
              cursor: refreshing ? "not-allowed" : "pointer",
              opacity: refreshing ? 0.65 : 1,
            }}
          >
            <FaSyncAlt
              style={{
                animation: refreshing
                  ? "dashboardRefreshSpin 1s linear infinite"
                  : "none",
              }}
            />

            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      <style jsx>{`
        @keyframes dashboardRefreshSpin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>

      {/* ERROR MESSAGE */}

      {error && (
        <div
          role="alert"
          style={{
            padding: "14px 18px",
            marginBottom: "20px",
            borderRadius: "8px",
            background: "#fff1f0",
            color: "#c0392b",
          }}
        >
          {error}
        </div>
      )}

      {/* REFRESH INDICATOR */}

      {refreshing && (
        <div
          aria-live="polite"
          style={{
            marginBottom: "15px",
            color: "#64748b",
            fontSize: "13px",
          }}
        >
          Updating inventory information...
        </div>
      )}

      {/* STATISTICS */}

      <div className="inventory-statistics">
        {statistics.map((item) => {
          const Icon = item.icon;

          return (
            <div
              className="inventory-stat-card"
              key={item.title}
            >
              <div className={`stat-icon ${item.color}`}>
                <Icon />
              </div>

              <div className="stat-information">
                <span>{item.title}</span>
                <h2>{item.value}</h2>
                <small>{item.description}</small>
              </div>
            </div>
          );
        })}
      </div>

      {/* ADDITIONAL STOCK STATISTICS */}

      <div
        className="inventory-movement-cards"
        style={{
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
        }}
      >
        <div className="movement-card stock-in-card">
          <div className="movement-icon">
            <FaArrowDown />
          </div>

          <div>
            <span>Today's Stock In</span>

            <h2>
              {formatNumber(movements.todayStockIn)} Units
            </h2>

            <small>Products received today</small>
          </div>
        </div>

        <div className="movement-card stock-out-card">
          <div className="movement-icon">
            <FaArrowUp />
          </div>

          <div>
            <span>Today's Stock Out</span>

            <h2>
              {formatNumber(movements.todayStockOut)} Units
            </h2>

            <small>Products issued today</small>
          </div>
        </div>

        <div className="movement-card">
          <div className="movement-icon">
            <FaExclamationTriangle />
          </div>

          <div>
            <span>Out of Stock</span>

            <h2>
              {formatNumber(
                dashboard.statistics.outOfStockItems || 0
              )}
            </h2>

            <small>
              Products with no available stock
            </small>
          </div>
        </div>
      </div>

      {/* PRODUCT CATEGORIES */}

      <section className="inventory-section">
        <div className="inventory-section-heading">
          <div>
            <h2>Product Categories</h2>

            <p>
              Explore your swimming pool inventory.
            </p>
          </div>

          <span>
            {categories.length} Main Categories
          </span>
        </div>

        <div className="inventory-category-grid">
          {categories.length === 0 ? (
            <div className="empty-table">
              No active main categories found.
            </div>
          ) : (
            categories.map((category) => {
              const Icon =
                categoryIcons[category.slug] || defaultIcon;

              return (
                <a
                  href={`/inventory/products/${category.slug}`}
                  className="inventory-category-card"
                  key={category._id}
                >
                  <div className="category-card-top">
                    <div className="category-icon">
                      <Icon />
                    </div>

                    <FaArrowRight className="category-arrow" />
                  </div>

                  <h3>{category.name}</h3>

                  <p>
                    {category.subcategoryCount > 0
                      ? `${category.subcategoryCount} subcategories`
                      : "Swimming pool inventory"}
                  </p>

                  <div className="category-card-bottom">
                    <span>Available Quantity</span>

                    <strong>
                      {formatNumber(category.quantity)} Units
                    </strong>
                  </div>
                </a>
              );
            })
          )}
        </div>
      </section>

      {/* RECENT MOVEMENTS */}

      <section className="inventory-section">
        <div className="inventory-section-heading">
          <div>
            <h2>Recent Stock Movements</h2>

            <p>
              Latest inventory transactions, including reversals.
            </p>
          </div>

          <a href="/inventory/stock-history">
            View All <FaArrowRight />
          </a>
        </div>

        <div className="inventory-table-container">
          <table className="inventory-table">
            <thead>
              <tr>
                <th>Transaction ID</th>
                <th>Product</th>
                <th>Type</th>
                <th>Quantity</th>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {recentMovements.length === 0 ? (
                <tr>
                  <td colSpan="6" className="empty-table">
                    No stock transactions available yet.
                    <br />
                    Your inventory movements will appear here.
                  </td>
                </tr>
              ) : (
                recentMovements.map((transaction) => {
                  const transactionType =
                    transaction.transactionType;

                  const status =
                    transaction.status || "POSTED";

                  const typeStyle =
                    getTransactionTypeStyle(transactionType);

                  const statusStyle =
                    getStatusStyle(status, transactionType);

                  return (
                    <tr key={transaction._id}>
                      {/* TRANSACTION ID */}

                      <td>
                        <strong>
                          {transaction.transactionNumber || "-"}
                        </strong>

                        {transaction.originalTransactionNumber && (
                          <small
                            style={{
                              display: "block",
                              marginTop: "5px",
                              color: "#7e22ce",
                            }}
                          >
                            Original:{" "}
                            {transaction.originalTransactionNumber}
                          </small>
                        )}

                        {transaction.reversalTransactionNumber && (
                          <small
                            style={{
                              display: "block",
                              marginTop: "5px",
                              color: "#c0392b",
                            }}
                          >
                            Reversed by:{" "}
                            {transaction.reversalTransactionNumber}
                          </small>
                        )}

                        {transaction.reversalReason && (
                          <small
                            style={{
                              display: "block",
                              marginTop: "5px",
                              maxWidth: "190px",
                              whiteSpace: "normal",
                              color: "#64748b",
                            }}
                          >
                            Reason: {transaction.reversalReason}
                          </small>
                        )}
                      </td>

                      {/* PRODUCTS */}

                      <td>
                        <div>
                          {!transaction.products ||
                          transaction.products.length === 0 ? (
                            "-"
                          ) : (
                            transaction.products.map(
                              (product, index) => (
                                <div
                                  key={`${product.sku || product.name}-${index}`}
                                  style={{ marginBottom: "5px" }}
                                >
                                  {product.name}

                                  <small
                                    style={{
                                      display: "block",
                                      color: "#64748b",
                                    }}
                                  >
                                    {product.sku || "-"}
                                  </small>
                                </div>
                              )
                            )
                          )}
                        </div>
                      </td>

                      {/* TRANSACTION TYPE */}

                      <td>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "5px 9px",
                            borderRadius: "6px",
                            fontSize: "12px",
                            fontWeight: 600,
                            background: typeStyle.background,
                            color: typeStyle.color,
                          }}
                        >
                          {getTransactionLabel(transactionType)}
                        </span>
                      </td>

                      {/* QUANTITY */}

                      <td>
                        <strong>
                          {formatNumber(transaction.totalQuantity)}
                        </strong>

                        {status === "REVERSED" && (
                          <small
                            style={{
                              display: "block",
                              color: "#c0392b",
                              marginTop: "4px",
                            }}
                          >
                            No effective movement
                          </small>
                        )}
                      </td>

                      {/* DATE */}

                      <td>
                        {formatDate(transaction.transactionDate)}
                      </td>

                      {/* STATUS */}

                      <td>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "5px 9px",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: 700,
                            letterSpacing: "0.3px",
                            ...statusStyle,
                          }}
                        >
                          {status}
                        </span>

                        {transactionType === "REVERSAL" && (
                          <small
                            style={{
                              display: "block",
                              marginTop: "5px",
                              color: "#7e22ce",
                            }}
                          >
                            Corrective entry
                          </small>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}