"use client";

import { useState } from "react";

import {
  FaBoxes,
  FaBoxOpen,
  FaWarehouse,
  FaChartBar,
  FaExclamationTriangle,
  FaArrowDown,
  FaSyncAlt,
} from "react-icons/fa";

import "./stock-overview.css";

const API_URL = "/api/inventory/stock-overview";

function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-PK");
}

function formatCurrency(value) {
  return Number(value || 0).toLocaleString("en-PK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function formatDate(date) {
  if (!date) return "-";

  return new Date(date).toLocaleDateString("en-PK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function StockOverviewClient({
  initialData,
  initialError = "",
}) {
  const [data, setData] = useState(initialData);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(initialError);

  async function loadOverview() {
    if (refreshing) return;

    try {
      setRefreshing(true);
      setError("");

      const response = await fetch(API_URL, {
        method: "GET",
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load stock overview."
        );
      }

      setData(result);
    } catch (err) {
      console.error("STOCK OVERVIEW REFRESH ERROR:", err);

      setError(
        err.message || "Unable to load stock overview."
      );
    } finally {
      setRefreshing(false);
    }
  }

  if (!data) {
    return (
      <div className="stock-overview-error">
        <h3>Unable to load Stock Overview</h3>

        <p>
          {error || "Please try loading the information again."}
        </p>

        <button
          onClick={loadOverview}
          disabled={refreshing}
        >
          <FaSyncAlt />
          {refreshing ? "Loading..." : "Try Again"}
        </button>
      </div>
    );
  }

  const summary = data.summary || {};

  const categoryStock = data.categoryStock || [];
  const warehouseStock = data.warehouseStock || [];
  const lowStockProducts = data.lowStockProducts || [];
  const recentTransactions = data.recentTransactions || [];

  const cards = [
    {
      title: "Total Products",
      value: summary.totalProducts,
      icon: <FaBoxes />,
      description: "Registered active products",
      color: "blue",
    },
    {
      title: "Total Stock",
      value: summary.totalStock,
      icon: <FaBoxOpen />,
      description: "Quantity across all warehouses",
      color: "green",
    },
    {
      title: "Available Stock",
      value: summary.availableStock,
      icon: <FaChartBar />,
      description: "Stock available for use",
      color: "purple",
    },
    {
      title: "Reserved Stock",
      value: summary.reservedStock,
      icon: <FaWarehouse />,
      description: "Quantity reserved",
      color: "orange",
    },
    {
      title: "Low Stock Products",
      value: summary.lowStockCount,
      icon: <FaExclamationTriangle />,
      description: "At or below minimum stock",
      color: "red",
    },
  ];

  const maximumCategoryStock = Math.max(
    1,
    ...categoryStock.map((item) => item.quantity)
  );

  return (
    <div className="stock-overview-page">
      <div className="stock-overview-heading">
        <div>
          <div className="stock-overview-breadcrumb">
            Inventory / Stock Overview
          </div>

          <h1>Stock Overview</h1>

          <p>
            Monitor your Pool Captain inventory and warehouse
            stock levels.
          </p>
        </div>

        <button
          className="stock-refresh-button"
          onClick={loadOverview}
          disabled={refreshing}
        >
          <FaSyncAlt
            style={{
              animation: refreshing
                ? "stockOverviewSpin 1s linear infinite"
                : "none",
            }}
          />

          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <style jsx>{`
        @keyframes stockOverviewSpin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>

      {error && (
        <div
          className="stock-overview-error"
          role="alert"
        >
          <p>{error}</p>
          <small>
            The previously loaded information is still displayed.
          </small>
        </div>
      )}

      <div className="stock-summary-grid">
        {cards.map((card) => (
          <div
            className={`stock-summary-card ${card.color}`}
            key={card.title}
          >
            <div className="stock-summary-top">
              <span>{card.title}</span>

              <div className="stock-summary-icon">
                {card.icon}
              </div>
            </div>

            <h2>{formatNumber(card.value)}</h2>

            <p>{card.description}</p>
          </div>
        ))}
      </div>

      <div className="stock-overview-small-stats">
        <div>
          <span>Categories</span>
          <strong>
            {formatNumber(summary.totalCategories)}
          </strong>
        </div>

        <div>
          <span>Brands</span>
          <strong>
            {formatNumber(summary.totalBrands)}
          </strong>
        </div>

        <div>
          <span>Warehouses</span>
          <strong>
            {formatNumber(summary.totalWarehouses)}
          </strong>
        </div>
      </div>

      <div className="stock-overview-grid">
        <section className="stock-overview-panel">
          <div className="stock-panel-heading">
            <div>
              <h3>Category-wise Stock</h3>
              <p>Inventory quantity by product category</p>
            </div>

            <FaChartBar />
          </div>

          {categoryStock.length === 0 ? (
            <div className="stock-empty">
              No stock records available yet.
            </div>
          ) : (
            <div className="stock-category-list">
              {categoryStock.map((item) => {
                const percentage =
                  (item.quantity / maximumCategoryStock) * 100;

                return (
                  <div
                    className="stock-category-item"
                    key={item._id}
                  >
                    <div className="stock-category-info">
                      <strong>{item.name}</strong>

                      <span>
                        {formatNumber(item.quantity)} units
                      </span>
                    </div>

                    <div className="stock-progress-track">
                      <div
                        className="stock-progress-fill"
                        style={{
                          width: `${percentage}%`,
                        }}
                      />
                    </div>

                    <div className="stock-category-footer">
                      <span>
                        Reserved: {formatNumber(item.reserved)}
                      </span>

                      <span>
                        Available:{" "}
                        {formatNumber(
                          Math.max(
                            0,
                            item.quantity - item.reserved
                          )
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="stock-overview-panel">
          <div className="stock-panel-heading">
            <div>
              <h3>Warehouse Stock</h3>
              <p>Current stock in each warehouse</p>
            </div>

            <FaWarehouse />
          </div>

          {warehouseStock.length === 0 ? (
            <div className="stock-empty">
              No warehouse stock records available.
            </div>
          ) : (
            <div className="stock-warehouse-list">
              {warehouseStock.map((item) => (
                <div
                  className="stock-warehouse-item"
                  key={item._id}
                >
                  <div className="stock-warehouse-icon">
                    <FaWarehouse />
                  </div>

                  <div className="stock-warehouse-details">
                    <strong>{item.name}</strong>
                    <span>{item.code}</span>
                  </div>

                  <div className="stock-warehouse-quantity">
                    <strong>
                      {formatNumber(item.quantity)}
                    </strong>

                    <span>Units</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="stock-overview-panel stock-low-stock-panel">
        <div className="stock-panel-heading">
          <div>
            <h3>Low Stock Products</h3>
            <p>
              Products at or below their minimum stock level
            </p>
          </div>

          <FaExclamationTriangle />
        </div>

        {lowStockProducts.length === 0 ? (
          <div className="stock-empty">
            No low-stock products found.
          </div>
        ) : (
          <div className="stock-table-wrapper">
            <table className="stock-overview-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th>Brand</th>
                  <th>Available</th>
                  <th>Minimum Stock</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {lowStockProducts.map((product) => (
                  <tr key={product._id}>
                    <td>
                      <strong>{product.name}</strong>
                    </td>

                    <td>{product.sku}</td>

                    <td>{product.category}</td>

                    <td>{product.brand}</td>

                    <td>
                      <strong>
                        {formatNumber(product.available)}
                      </strong>
                    </td>

                    <td>
                      {formatNumber(product.minimumStock)}
                    </td>

                    <td>
                      <span className="stock-status-low">
                        Low Stock
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="stock-overview-panel stock-transactions-panel">
        <div className="stock-panel-heading">
          <div>
            <h3>Recent Stock Transactions</h3>
            <p>Latest posted inventory transactions</p>
          </div>

          <FaArrowDown />
        </div>

        {recentTransactions.length === 0 ? (
          <div className="stock-empty">
            No stock transactions found.
          </div>
        ) : (
          <div className="stock-table-wrapper">
            <table className="stock-overview-table">
              <thead>
                <tr>
                  <th>Transaction No.</th>
                  <th>Type</th>
                  <th>Date</th>
                  <th>Warehouse</th>
                  <th>Supplier</th>
                  <th>Items</th>
                  <th>Total Quantity</th>
                  <th>Amount</th>
                </tr>
              </thead>

              <tbody>
                {recentTransactions.map((transaction) => (
                  <tr key={transaction._id}>
                    <td>
                      <strong>
                        {transaction.transactionNumber}
                      </strong>

                      {transaction.originalTransactionNumber && (
                        <small
                          style={{
                            display: "block",
                            color: "#7e22ce",
                            marginTop: "4px",
                          }}
                        >
                          Original:{" "}
                          {transaction.originalTransactionNumber}
                        </small>
                      )}

                      {transaction.reversalReason && (
                        <small
                          style={{
                            display: "block",
                            color: "#64748b",
                            marginTop: "4px",
                          }}
                        >
                          Reason: {transaction.reversalReason}
                        </small>
                      )}
                    </td>

                    <td>
                      <span className="stock-status-in">
                        {transaction.transactionType.replace(
                          "_",
                          " "
                        )}
                      </span>

                      {transaction.status === "REVERSED" && (
                        <small
                          style={{
                            display: "block",
                            color: "#c0392b",
                            marginTop: "4px",
                          }}
                        >
                          Reversed
                        </small>
                      )}
                    </td>

                    <td>
                      {formatDate(transaction.transactionDate)}
                    </td>

                    <td>
                      {transaction.warehouse?.name || "—"}
                    </td>

                    <td>{transaction.vendor || "—"}</td>

                    <td>{transaction.itemCount}</td>

                    <td>
                      {formatNumber(transaction.totalQuantity)}
                    </td>

                    <td>
                      Rs. {formatCurrency(transaction.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}