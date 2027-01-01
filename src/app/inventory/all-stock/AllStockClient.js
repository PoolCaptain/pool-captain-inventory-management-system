"use client";

import { useMemo, useState } from "react";

import {
  FaSearch,
  FaBox,
  FaBoxes,
  FaWarehouse,
  FaFilter,
  FaSync,
  FaTimes,
  FaChevronDown,
  FaLayerGroup,
} from "react-icons/fa";

import "./all-stock.css";

const formatNumber = (value) =>
  new Intl.NumberFormat("en-PK", {
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

function getAttributeEntries(attributes) {
  if (!attributes) return [];

  if (attributes instanceof Map) {
    return Array.from(attributes.entries());
  }

  return Object.entries(attributes);
}

function formatAttributeLabel(value) {
  return String(value)
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function normalizeValue(value) {
  return String(value ?? "").trim().toLowerCase();
}

export default function AllStockClient({
  initialData,
  initialError = "",
}) {
  // Initial data is supplied by the server page.
  const [products, setProducts] = useState(
    initialData?.products || []
  );

  const [warehouses, setWarehouses] = useState(
    initialData?.warehouses || []
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);

  // Search
  const [search, setSearch] = useState("");
  const [categorySearch, setCategorySearch] = useState("");

  // Filters
  const [filters, setFilters] = useState({
    category: "",
    brand: "",
    series: "",
    warehouse: "",
    stockStatus: "IN_STOCK",
  });

  const [attributeFilters, setAttributeFilters] = useState({});

  const [showZeroStock, setShowZeroStock] = useState(false);
  const [showFilters, setShowFilters] = useState(true);

  // ==========================================
  // REFRESH STOCK
  // ==========================================

  async function fetchStock() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/inventory/all-stock", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to fetch product stock."
        );
      }

      setProducts(result.products || []);
      setWarehouses(result.warehouses || []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  // ==========================================
  // CATEGORIES
  // ==========================================

  const categories = useMemo(() => {
    const map = new Map();

    products.forEach((product) => {
      if (product.category?._id) {
        map.set(String(product.category._id), product.category);
      }
    });

    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [products]);

  // Search categories by name
  const matchingCategories = useMemo(() => {
    const value = normalizeValue(categorySearch);

    if (!value) return categories;

    return categories.filter((category) =>
      normalizeValue(category.name).includes(value)
    );
  }, [categories, categorySearch]);

  // ==========================================
  // BRANDS
  // ==========================================

  const brands = useMemo(() => {
    const map = new Map();

    products.forEach((product) => {
      const matchesCategory =
        !filters.category ||
        String(product.category?._id) === filters.category;

      if (matchesCategory && product.brand?._id) {
        map.set(String(product.brand._id), product.brand);
      }
    });

    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [products, filters.category]);

  // ==========================================
  // SERIES
  // ==========================================

  const series = useMemo(() => {
    const map = new Map();

    products.forEach((product) => {
      const matchesCategory =
        !filters.category ||
        String(product.category?._id) === filters.category;

      const matchesBrand =
        !filters.brand ||
        String(product.brand?._id) === filters.brand;

      if (
        matchesCategory &&
        matchesBrand &&
        product.series?._id
      ) {
        map.set(String(product.series._id), product.series);
      }
    });

    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [products, filters.category, filters.brand]);

  // ==========================================
  // DYNAMIC ATTRIBUTE FILTERS
  // ==========================================

  const attributeOptions = useMemo(() => {
    const options = {};

    products.forEach((product) => {
      const matchesCategory =
        !filters.category ||
        String(product.category?._id) === filters.category;

      const matchesBrand =
        !filters.brand ||
        String(product.brand?._id) === filters.brand;

      const matchesSeries =
        !filters.series ||
        String(product.series?._id) === filters.series;

      if (!matchesCategory || !matchesBrand || !matchesSeries) {
        return;
      }

      getAttributeEntries(product.attributes).forEach(
        ([key, value]) => {
          if (
            value === null ||
            value === undefined ||
            !String(value).trim()
          ) {
            return;
          }

          if (!options[key]) {
            options[key] = new Set();
          }

          options[key].add(String(value).trim());
        }
      );
    });

    return Object.entries(options)
      .map(([key, values]) => ({
        key,
        label: formatAttributeLabel(key),
        values: Array.from(values).sort((a, b) =>
          a.localeCompare(b, undefined, {
            numeric: true,
            sensitivity: "base",
          })
        ),
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [products, filters.category, filters.brand, filters.series]);

  // ==========================================
  // FILTER PRODUCTS
  // ==========================================

  const filteredProducts = useMemo(() => {
    const searchValue = normalizeValue(search);

    return products.filter((product) => {
      // Product search
      const matchesProductSearch =
        !searchValue ||
        normalizeValue(product.name).includes(searchValue) ||
        normalizeValue(product.sku).includes(searchValue) ||
        normalizeValue(product.brand?.name).includes(searchValue) ||
        normalizeValue(product.series?.name).includes(searchValue);

      // Category search
      const matchesCategorySearch =
        !categorySearch ||
        normalizeValue(product.category?.name).includes(
          normalizeValue(categorySearch)
        );

      // Category selection
      const matchesCategory =
        !filters.category ||
        String(product.category?._id) === filters.category;

      // Brand
      const matchesBrand =
        !filters.brand ||
        String(product.brand?._id) === filters.brand;

      // Series
      const matchesSeries =
        !filters.series ||
        String(product.series?._id) === filters.series;

      // Warehouse
      const matchesWarehouse =
        !filters.warehouse ||
        (product.warehouses || []).some(
          (item) =>
            String(item.warehouseId) === filters.warehouse
        );

      // Stock status
      const matchesStock =
        filters.stockStatus === "ALL" ||
        (filters.stockStatus === "IN_STOCK" &&
          product.totalAvailable > 0) ||
        (filters.stockStatus === "OUT_OF_STOCK" &&
          product.totalAvailable <= 0);

      // Show/hide zero stock
      const matchesZeroStock =
        showZeroStock || product.totalAvailable > 0;

      // Dynamic attributes
      const attributes = Object.fromEntries(
        getAttributeEntries(product.attributes)
      );

      const matchesAttributes = Object.entries(
        attributeFilters
      ).every(([key, selectedValue]) => {
        if (!selectedValue) return true;

        return (
          normalizeValue(attributes[key]) ===
          normalizeValue(selectedValue)
        );
      });

      return (
        matchesProductSearch &&
        matchesCategorySearch &&
        matchesCategory &&
        matchesBrand &&
        matchesSeries &&
        matchesWarehouse &&
        matchesStock &&
        matchesZeroStock &&
        matchesAttributes
      );
    });
  }, [
    products,
    search,
    categorySearch,
    filters,
    attributeFilters,
    showZeroStock,
  ]);

  // ==========================================
  // SUMMARY
  // ==========================================

  const summary = useMemo(() => {
    return {
      products: filteredProducts.length,

      totalQuantity: filteredProducts.reduce(
        (total, product) =>
          total + Number(product.totalQuantity || 0),
        0
      ),

      totalReserved: filteredProducts.reduce(
        (total, product) =>
          total + Number(product.totalReserved || 0),
        0
      ),

      totalAvailable: filteredProducts.reduce(
        (total, product) =>
          total + Number(product.totalAvailable || 0),
        0
      ),

      inStock: filteredProducts.filter(
        (product) => product.totalAvailable > 0
      ).length,

      outOfStock: filteredProducts.filter(
        (product) => product.totalAvailable <= 0
      ).length,
    };
  }, [filteredProducts]);

  // ==========================================
  // FILTER HANDLERS
  // ==========================================

  function updateFilter(key, value) {
    setFilters((previous) => {
      const updated = {
        ...previous,
        [key]: value,
      };

      if (key === "category") {
        updated.brand = "";
        updated.series = "";
      }

      if (key === "brand") {
        updated.series = "";
      }

      return updated;
    });

    if (
      key === "category" ||
      key === "brand" ||
      key === "series"
    ) {
      setAttributeFilters({});
    }
  }

  function updateAttributeFilter(key, value) {
    setAttributeFilters((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  // Select category from category search
  function selectCategory(category) {
    setFilters((previous) => ({
      ...previous,
      category: String(category._id),
      brand: "",
      series: "",
    }));

    setCategorySearch(category.name);
    setAttributeFilters({});
  }

  function clearCategorySearch() {
    setCategorySearch("");

    setFilters((previous) => ({
      ...previous,
      category: "",
      brand: "",
      series: "",
    }));

    setAttributeFilters({});
  }

  function resetFilters() {
    setSearch("");
    setCategorySearch("");

    setFilters({
      category: "",
      brand: "",
      series: "",
      warehouse: "",
      stockStatus: "IN_STOCK",
    });

    setAttributeFilters({});
    setShowZeroStock(false);
  }

  const activeFilterCount =
    Object.values(filters).filter(
      (value) => value && value !== "IN_STOCK"
    ).length +
    Object.values(attributeFilters).filter(Boolean).length;

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="all-stock-page">

      {/* HEADER */}

      <div className="all-stock-header">
        <div className="all-stock-heading">
          <div className="all-stock-heading-icon">
            <FaBoxes />
          </div>

          <div>
            <h1>All Product Stock</h1>
            <p>
              Search products by category, name, specifications
              and warehouse stock.
            </p>
          </div>
        </div>

        <button
          className="all-stock-refresh"
          onClick={fetchStock}
          disabled={loading}
        >
          <FaSync
            className={loading ? "all-stock-spinning" : ""}
          />
          Refresh Stock
        </button>
      </div>

      {/* SUMMARY */}

      <div className="all-stock-summary">

        <div className="all-stock-summary-card">
          <div className="all-stock-summary-icon blue">
            <FaBox />
          </div>

          <div>
            <span>Total Products</span>
            <strong>{formatNumber(summary.products)}</strong>
          </div>
        </div>

        <div className="all-stock-summary-card">
          <div className="all-stock-summary-icon purple">
            <FaBoxes />
          </div>

          <div>
            <span>Physical Quantity</span>
            <strong>{formatNumber(summary.totalQuantity)}</strong>
          </div>
        </div>

        <div className="all-stock-summary-card">
          <div className="all-stock-summary-icon orange">
            <FaWarehouse />
          </div>

          <div>
            <span>Reserved Quantity</span>
            <strong>{formatNumber(summary.totalReserved)}</strong>
          </div>
        </div>

        <div className="all-stock-summary-card">
          <div className="all-stock-summary-icon green">
            <FaBoxes />
          </div>

          <div>
            <span>Available Quantity</span>
            <strong>{formatNumber(summary.totalAvailable)}</strong>
          </div>
        </div>

      </div>

      {/* SEARCH */}

      <div className="all-stock-search-section">

        <div className="all-stock-search-box">
          <FaSearch />

          <input
            type="text"
            placeholder="Search product name, SKU, brand or series..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          {search && (
            <button onClick={() => setSearch("")}>
              <FaTimes />
            </button>
          )}
        </div>

        <button
          className={`all-stock-filter-toggle ${
            showFilters ? "active" : ""
          }`}
          onClick={() =>
            setShowFilters((previous) => !previous)
          }
        >
          <FaFilter />
          Filters

          {activeFilterCount > 0 && (
            <span>{activeFilterCount}</span>
          )}

          <FaChevronDown />
        </button>

      </div>

      {/* FILTER PANEL */}

      {showFilters && (
        <div className="all-stock-filter-panel">

          <div className="all-stock-filter-heading">
            <div>
              <h3>Product Filters</h3>
              <p>
                Search categories and filter their products.
              </p>
            </div>

            <button onClick={resetFilters}>
              <FaTimes />
              Clear All
            </button>
          </div>

          {/* CATEGORY SEARCH */}

          <div className="all-stock-category-search">
            <label>
              <FaLayerGroup />
              Search Category
            </label>

            <div className="all-stock-category-search-input">
              <FaSearch />

              <input
                type="text"
                placeholder="Type category name, e.g. Swimming Pool Pumps..."
                value={categorySearch}
                onChange={(event) => {
                  setCategorySearch(event.target.value);

                  if (!event.target.value) {
                    clearCategorySearch();
                  } else {
                    setFilters((previous) => ({
                      ...previous,
                      category: "",
                      brand: "",
                      series: "",
                    }));

                    setAttributeFilters({});
                  }
                }}
              />

              {categorySearch && (
                <button onClick={clearCategorySearch}>
                  <FaTimes />
                </button>
              )}
            </div>

            {categorySearch && !filters.category && (
              <div className="all-stock-category-suggestions">
                {matchingCategories.length > 0 ? (
                  matchingCategories.map((category) => (
                    <button
                      key={category._id}
                      onClick={() => selectCategory(category)}
                    >
                      <FaLayerGroup />
                      {category.name}
                    </button>
                  ))
                ) : (
                  <div>No matching categories found.</div>
                )}
              </div>
            )}

            {filters.category && (
              <div className="all-stock-selected-category">
                Selected Category:{" "}
                <strong>
                  {
                    categories.find(
                      (category) =>
                        String(category._id) === filters.category
                    )?.name
                  }
                </strong>

                <button onClick={clearCategorySearch}>
                  Change Category
                </button>
              </div>
            )}
          </div>

          <div className="all-stock-filter-grid">

            {/* CATEGORY DROPDOWN */}

            <div className="all-stock-filter-field">
              <label>Category</label>

              <select
                value={filters.category}
                onChange={(event) => {
                  const selected = categories.find(
                    (category) =>
                      String(category._id) === event.target.value
                  );

                  if (selected) {
                    selectCategory(selected);
                  } else {
                    clearCategorySearch();
                  }
                }}
              >
                <option value="">All Categories</option>

                {categories.map((category) => (
                  <option
                    key={category._id}
                    value={category._id}
                  >
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            {/* BRAND */}

            <div className="all-stock-filter-field">
              <label>Brand</label>

              <select
                value={filters.brand}
                onChange={(event) =>
                  updateFilter("brand", event.target.value)
                }
              >
                <option value="">All Brands</option>

                {brands.map((brand) => (
                  <option key={brand._id} value={brand._id}>
                    {brand.name}
                  </option>
                ))}
              </select>
            </div>

            {/* SERIES */}

            <div className="all-stock-filter-field">
              <label>Series</label>

              <select
                value={filters.series}
                onChange={(event) =>
                  updateFilter("series", event.target.value)
                }
              >
                <option value="">All Series</option>

                {series.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>

            {/* WAREHOUSE */}

            <div className="all-stock-filter-field">
              <label>Warehouse</label>

              <select
                value={filters.warehouse}
                onChange={(event) =>
                  updateFilter("warehouse", event.target.value)
                }
              >
                <option value="">All Warehouses</option>

                {warehouses.map((warehouse) => (
                  <option
                    key={warehouse._id}
                    value={warehouse._id}
                  >
                    {warehouse.name}
                  </option>
                ))}
              </select>
            </div>

            {/* STOCK STATUS */}

            <div className="all-stock-filter-field">
              <label>Stock Status</label>

              <select
                value={filters.stockStatus}
                onChange={(event) =>
                  updateFilter("stockStatus", event.target.value)
                }
              >
                <option value="IN_STOCK">In Stock</option>
                <option value="OUT_OF_STOCK">Out of Stock</option>
                <option value="ALL">All Products</option>
              </select>
            </div>

            {/* DYNAMIC ATTRIBUTES */}

            {attributeOptions.map((attribute) => (
              <div
                className="all-stock-filter-field"
                key={attribute.key}
              >
                <label>{attribute.label}</label>

                <select
                  value={attributeFilters[attribute.key] || ""}
                  onChange={(event) =>
                    updateAttributeFilter(
                      attribute.key,
                      event.target.value
                    )
                  }
                >
                  <option value="">
                    All {attribute.label}
                  </option>

                  {attribute.values.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </div>
            ))}

          </div>

          {/* ZERO STOCK */}

          <label className="all-stock-zero-toggle">
            <input
              type="checkbox"
              checked={showZeroStock}
              onChange={(event) => {
                const checked = event.target.checked;

                setShowZeroStock(checked);

                if (checked && filters.stockStatus === "IN_STOCK") {
                  setFilters((previous) => ({
                    ...previous,
                    stockStatus: "ALL",
                  }));
                }

                if (!checked && filters.stockStatus === "OUT_OF_STOCK") {
                  setFilters((previous) => ({
                    ...previous,
                    stockStatus: "IN_STOCK",
                  }));
                }
              }}
            />

            Show out-of-stock products
          </label>

        </div>
      )}

      {/* RESULTS */}

      <div className="all-stock-results">

        <div className="all-stock-results-header">
          <div>
            <h2>Product Inventory</h2>

            <p>
              Showing {formatNumber(filteredProducts.length)} products
            </p>
          </div>

          <div className="all-stock-results-badges">
            <span className="all-stock-in-badge">
              In Stock: {formatNumber(summary.inStock)}
            </span>

            <span className="all-stock-out-badge">
              Out of Stock: {formatNumber(summary.outOfStock)}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="all-stock-message">
            Loading product inventory...
          </div>
        ) : error ? (
          <div className="all-stock-error">
            {error}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="all-stock-message">
            No products found. Try another category, product name or filter.
          </div>
        ) : (

          <div className="all-stock-table-wrapper">

            <table className="all-stock-table">

              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th>Brand</th>
                  <th>Series</th>
                  <th>Specifications</th>
                  <th>Unit</th>
                  <th>Warehouse Stock</th>
                  <th>Total Qty</th>
                  <th>Reserved</th>
                  <th>Available</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredProducts.map((product) => {
                  const attributes = getAttributeEntries(
                    product.attributes
                  );

                  const warehouseRows = filters.warehouse
                    ? (product.warehouses || []).filter(
                        (item) =>
                          String(item.warehouseId) ===
                          filters.warehouse
                      )
                    : product.warehouses || [];

                  return (
                    <tr key={product._id}>

                      <td>
                        <div className="all-stock-product-name">
                          {product.image?.url && (
                            <img
                              src={product.image.url}
                              alt={product.name}
                            />
                          )}

                          <strong>{product.name}</strong>
                        </div>
                      </td>

                      <td>
                        <span className="all-stock-sku">
                          {product.sku}
                        </span>
                      </td>

                      <td>
                        {product.category?.name || "-"}
                      </td>

                      <td>
                        {product.brand?.name || "-"}
                      </td>

                      <td>
                        {product.series?.name || "-"}
                      </td>

                      <td>
                        <div className="all-stock-attributes">
                          {attributes.length > 0 ? (
                            attributes.map(([key, value]) => (
                              <span key={key}>
                                <b>
                                  {formatAttributeLabel(key)}:
                                </b>{" "}
                                {value}
                              </span>
                            ))
                          ) : (
                            "-"
                          )}
                        </div>
                      </td>

                      <td>{product.unit || "PCS"}</td>

                      <td>
                        <div className="all-stock-warehouse-list">
                          {warehouseRows.length > 0 ? (
                            warehouseRows.map((item, index) => (
                              <div
                                key={`${product._id}-${index}`}
                              >
                                <span>
                                  {item.warehouseName}
                                </span>

                                <strong>
                                  {formatNumber(item.availableQuantity)}
                                </strong>
                              </div>
                            ))
                          ) : (
                            <span className="all-stock-no-stock">
                              No stock record
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="all-stock-number">
                        {formatNumber(product.totalQuantity)}
                      </td>

                      <td className="all-stock-number">
                        {formatNumber(product.totalReserved)}
                      </td>

                      <td>
                        <strong
                          className={
                            product.totalAvailable > 0
                              ? "all-stock-available"
                              : "all-stock-zero"
                          }
                        >
                          {formatNumber(product.totalAvailable)}
                        </strong>
                      </td>

                      <td>
                        {product.totalAvailable > 0 ? (
                          <span className="all-stock-status in">
                            In Stock
                          </span>
                        ) : (
                          <span className="all-stock-status out">
                            Out of Stock
                          </span>
                        )}
                      </td>

                    </tr>
                  );
                })}
              </tbody>

            </table>

          </div>
        )}

      </div>

    </div>
  );
}