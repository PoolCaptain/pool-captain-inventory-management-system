"use client";

import { useEffect, useMemo, useState } from "react";


import {
  FaSearch,
  FaBoxOpen,
  FaLayerGroup,
  FaWarehouse,
  FaFilter,
  FaTimes,
  FaRedo,
  FaBoxes,
} from "react-icons/fa";

import "./category-browse.css";

export default function CategoryBrowsePage() {
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("");

  const [browseData, setBrowseData] = useState(null);
  const [products, setProducts] = useState([]);

  const [selectedSubcategory, setSelectedSubcategory] = useState("");
  const [attributeFilters, setAttributeFilters] = useState({});
  const [selectedBrand, setSelectedBrand] = useState("");
  const [selectedSeries, setSelectedSeries] = useState("");

  const [search, setSearch] = useState("");

  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [error, setError] = useState("");

  // --------------------------------------------------
  // LOAD MAIN CATEGORIES
  // --------------------------------------------------

  useEffect(() => {
    loadCategories();
  }, []);

  async function loadCategories() {
    try {
      setLoadingCategories(true);
      setError("");

      const response = await fetch("/api/inventory/categories", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load categories.");
      }

      const allCategories = data.categories || [];

      const mainCategories = allCategories.filter(
        (category) => !category.parentCategory
      );

      setCategories(mainCategories);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingCategories(false);
    }
  }

  // --------------------------------------------------
  // LOAD CATEGORY PRODUCTS
  // --------------------------------------------------

  useEffect(() => {
    if (!selectedCategory) {
      setBrowseData(null);
      setProducts([]);
      return;
    }

    loadCategoryProducts(selectedCategory);
  }, [selectedCategory]);

  async function loadCategoryProducts(categoryId) {
    try {
      setLoadingProducts(true);
      setError("");

      setSelectedSubcategory("");
      setAttributeFilters({});
      setSelectedBrand("");
      setSelectedSeries("");
      setSearch("");

      const response = await fetch(
        `/api/inventory/category-browse?category=${categoryId}`,
        {
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load category products."
        );
      }

      setBrowseData(data);
      setProducts(data.products || []);
    } catch (err) {
      setBrowseData(null);
      setProducts([]);
      setError(err.message);
    } finally {
      setLoadingProducts(false);
    }
  }

  // --------------------------------------------------
  // SUBCATEGORIES
  // --------------------------------------------------

  const subcategories = useMemo(() => {
    if (!browseData?.categories) return [];

    return browseData.categories.filter(
      (category) =>
        category.parentCategory?.toString() === selectedCategory
    );
  }, [browseData, selectedCategory]);

  // --------------------------------------------------
  // ATTRIBUTE FILTERS
  // --------------------------------------------------

  const attributeDefinitions = useMemo(() => {
    const definitions = new Map();

    products.forEach((product) => {
      const hierarchy = product.category?.hierarchy || [];

      hierarchy.forEach((item) => {
        if (
          item.displayType === "ATTRIBUTE" &&
          item.key
        ) {
          definitions.set(item.key, {
            key: item.key,
            label: item.label || item.key,
            sortOrder: item.sortOrder || 0,
          });
        }
      });
    });

    return Array.from(definitions.values()).sort(
      (a, b) => a.sortOrder - b.sortOrder
    );
  }, [products]);

  // --------------------------------------------------
  // AVAILABLE ATTRIBUTE VALUES
  // --------------------------------------------------

  function getAttributeValues(key) {
    const values = new Set();

    products.forEach((product) => {
      const value = product.attributes?.[key];

      if (value !== undefined && value !== null && value !== "") {
        values.add(String(value));
      }
    });

    return Array.from(values).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true })
    );
  }

  // --------------------------------------------------
  // FILTER PRODUCTS
  // --------------------------------------------------

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      if (
        selectedSubcategory &&
        product.category?._id?.toString() !== selectedSubcategory
      ) {
        return false;
      }

      for (const [key, value] of Object.entries(attributeFilters)) {
        if (
          value &&
          String(product.attributes?.[key] || "") !== value
        ) {
          return false;
        }
      }

      if (
        selectedBrand &&
        product.brand?._id?.toString() !== selectedBrand
      ) {
        return false;
      }

      if (
        selectedSeries &&
        product.series?._id?.toString() !== selectedSeries
      ) {
        return false;
      }

      const searchText = search.toLowerCase().trim();

      if (searchText) {
        const searchable = [
          product.name,
          product.sku,
          product.brand?.name,
          product.series?.name,
          ...Object.values(product.attributes || {}),
        ]
          .join(" ")
          .toLowerCase();

        if (!searchable.includes(searchText)) {
          return false;
        }
      }

      return true;
    });
  }, [
    products,
    selectedSubcategory,
    attributeFilters,
    selectedBrand,
    selectedSeries,
    search,
  ]);

  // --------------------------------------------------
  // AVAILABLE BRANDS
  // --------------------------------------------------

  const availableBrands = useMemo(() => {
    const brands = new Map();

    products.forEach((product) => {
      if (product.brand?._id) {
        brands.set(product.brand._id.toString(), product.brand);
      }
    });

    return Array.from(brands.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [products]);

  // --------------------------------------------------
  // AVAILABLE SERIES
  // --------------------------------------------------

  const availableSeries = useMemo(() => {
    const series = new Map();

    filteredProducts.forEach((product) => {
      if (
        product.series?._id &&
        (!selectedBrand ||
          product.brand?._id?.toString() === selectedBrand)
      ) {
        series.set(product.series._id.toString(), product.series);
      }
    });

    return Array.from(series.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [filteredProducts, selectedBrand]);

  // --------------------------------------------------
  // FILTER RESET
  // --------------------------------------------------

  function resetFilters() {
    setSelectedSubcategory("");
    setAttributeFilters({});
    setSelectedBrand("");
    setSelectedSeries("");
    setSearch("");
  }

  function updateAttributeFilter(key, value) {
    setAttributeFilters((previous) => ({
      ...previous,
      [key]: previous[key] === value ? "" : value,
    }));

    setSelectedBrand("");
    setSelectedSeries("");
  }

  function formatQuantity(value) {
    return Number(value || 0).toLocaleString("en-PK");
  }

  // --------------------------------------------------
  // PAGE
  // --------------------------------------------------

  return (
    <div className="category-browse-layout">

        <div className="category-browse-page">

          <div className="browse-heading">
            <div>
              <h1>Inventory Category Browser</h1>
              <p>
                Browse stock by category, attributes, brand and series.
              </p>
            </div>

            <button
              className="browse-reset-btn"
              onClick={resetFilters}
              disabled={!selectedCategory}
            >
              <FaRedo /> Reset Filters
            </button>
          </div>

          {error && (
            <div className="browse-error">
              {error}
            </div>
          )}

          {/* MAIN CATEGORIES */}

          <section className="browse-section">
            <div className="browse-section-title">
              <FaLayerGroup />
              <h2>Main Categories</h2>
            </div>

            {loadingCategories ? (
              <div className="browse-loading">
                Loading categories...
              </div>
            ) : categories.length === 0 ? (
              <div className="browse-empty">
                No main categories found.
              </div>
            ) : (
              <div className="browse-category-grid">
                {categories.map((category) => (
                  <button
                    key={category._id}
                    className={`browse-category-card ${
                      selectedCategory === category._id
                        ? "active"
                        : ""
                    }`}
                    onClick={() =>
                      setSelectedCategory(category._id)
                    }
                  >
                    <FaLayerGroup />

                    <span>{category.name}</span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {selectedCategory && (
            <>
              {loadingProducts ? (
                <div className="browse-loading large">
                  Loading inventory...
                </div>
              ) : browseData ? (
                <>
                  {/* SUMMARY */}

                  <section className="browse-summary-grid">
                    <div className="browse-summary-card">
                      <FaBoxOpen />
                      <div>
                        <span>Total Products</span>
                        <strong>
                          {formatQuantity(
                            browseData.summary?.totalProducts
                          )}
                        </strong>
                      </div>
                    </div>

                    <div className="browse-summary-card">
                      <FaBoxes />
                      <div>
                        <span>Total Stock</span>
                        <strong>
                          {formatQuantity(
                            browseData.summary?.totalStock
                          )}
                        </strong>
                      </div>
                    </div>

                    <div className="browse-summary-card">
                      <FaWarehouse />
                      <div>
                        <span>Reserved</span>
                        <strong>
                          {formatQuantity(
                            browseData.summary?.totalReserved
                          )}
                        </strong>
                      </div>
                    </div>

                    <div className="browse-summary-card">
                      <FaFilter />
                      <div>
                        <span>Available Stock</span>
                        <strong>
                          {formatQuantity(
                            browseData.summary?.totalAvailable
                          )}
                        </strong>
                      </div>
                    </div>
                  </section>

                  {/* SUBCATEGORIES */}

                  {subcategories.length > 0 && (
                    <section className="browse-section">
                      <div className="browse-section-title">
                        <FaLayerGroup />
                        <h2>Subcategories</h2>
                      </div>

                      <div className="browse-filter-options">
                        <button
                          className={!selectedSubcategory ? "active" : ""}
                          onClick={() => {
                            setSelectedSubcategory("");
                            setAttributeFilters({});
                            setSelectedBrand("");
                            setSelectedSeries("");
                          }}
                        >
                          All Subcategories
                        </button>

                        {subcategories.map((category) => (
                          <button
                            key={category._id}
                            className={
                              selectedSubcategory === category._id
                                ? "active"
                                : ""
                            }
                            onClick={() => {
                              setSelectedSubcategory(category._id);
                              setAttributeFilters({});
                              setSelectedBrand("");
                              setSelectedSeries("");
                            }}
                          >
                            {category.name}
                          </button>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* ATTRIBUTES */}

                  {attributeDefinitions.map((attribute) => {
                    const values = getAttributeValues(attribute.key);

                    if (values.length === 0) return null;

                    return (
                      <section
                        className="browse-section"
                        key={attribute.key}
                      >
                        <div className="browse-section-title">
                          <FaFilter />
                          <h2>{attribute.label}</h2>
                        </div>

                        <div className="browse-filter-options">
                          {values.map((value) => (
                            <button
                              key={value}
                              className={
                                attributeFilters[attribute.key] === value
                                  ? "active"
                                  : ""
                              }
                              onClick={() =>
                                updateAttributeFilter(
                                  attribute.key,
                                  value
                                )
                              }
                            >
                              {value}
                            </button>
                          ))}
                        </div>
                      </section>
                    );
                  })}

                  {/* BRANDS */}

                  {availableBrands.length > 0 && (
                    <section className="browse-section">
                      <div className="browse-section-title">
                        <FaLayerGroup />
                        <h2>Brands</h2>
                      </div>

                      <div className="browse-filter-options">
                        <button
                          className={!selectedBrand ? "active" : ""}
                          onClick={() => {
                            setSelectedBrand("");
                            setSelectedSeries("");
                          }}
                        >
                          All Brands
                        </button>

                        {availableBrands.map((brand) => (
                          <button
                            key={brand._id}
                            className={
                              selectedBrand === brand._id
                                ? "active"
                                : ""
                            }
                            onClick={() => {
                              setSelectedBrand(
                                selectedBrand === brand._id
                                  ? ""
                                  : brand._id
                              );
                              setSelectedSeries("");
                            }}
                          >
                            {brand.name}
                          </button>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* SERIES */}

                  {availableSeries.length > 0 && (
                    <section className="browse-section">
                      <div className="browse-section-title">
                        <FaLayerGroup />
                        <h2>Series</h2>
                      </div>

                      <div className="browse-filter-options">
                        <button
                          className={!selectedSeries ? "active" : ""}
                          onClick={() => setSelectedSeries("")}
                        >
                          All Series
                        </button>

                        {availableSeries.map((series) => (
                          <button
                            key={series._id}
                            className={
                              selectedSeries === series._id
                                ? "active"
                                : ""
                            }
                            onClick={() =>
                              setSelectedSeries(
                                selectedSeries === series._id
                                  ? ""
                                  : series._id
                              )
                            }
                          >
                            {series.name}
                          </button>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* PRODUCT LIST */}

                  <section className="browse-products-section">
                    <div className="browse-products-heading">
                      <div>
                        <h2>Inventory Products</h2>
                        <p>
                          {filteredProducts.length} products found
                        </p>
                      </div>

                      <div className="browse-search">
                        <FaSearch />
                        <input
                          type="text"
                          placeholder="Search product, SKU, brand..."
                          value={search}
                          onChange={(event) =>
                            setSearch(event.target.value)
                          }
                        />

                        {search && (
                          <button onClick={() => setSearch("")}>
                            <FaTimes />
                          </button>
                        )}
                      </div>
                    </div>

                    {filteredProducts.length === 0 ? (
                      <div className="browse-empty">
                        No products match your selected filters.
                      </div>
                    ) : (
                      <div className="browse-product-grid">
                        {filteredProducts.map((product) => (
                          <div
                            className="browse-product-card"
                            key={product._id}
                          >
                            <div className="browse-product-image">
                              {product.image?.url ? (
                                <img
                                  src={product.image.url}
                                  alt={product.name}
                                />
                              ) : (
                                <FaBoxOpen />
                              )}
                            </div>

                            <div className="browse-product-content">
                              <h3>{product.name}</h3>

                              <span className="browse-sku">
                                SKU: {product.sku}
                              </span>

                              <div className="browse-product-details">
                                <p>
                                  <span>Category</span>
                                  <strong>
                                    {product.category?.name || "-"}
                                  </strong>
                                </p>

                                <p>
                                  <span>Brand</span>
                                  <strong>
                                    {product.brand?.name || "-"}
                                  </strong>
                                </p>

                                <p>
                                  <span>Series</span>
                                  <strong>
                                    {product.series?.name || "-"}
                                  </strong>
                                </p>

                                {Object.entries(
                                  product.attributes || {}
                                ).map(([key, value]) => (
                                  <p key={key}>
                                    <span>{key}</span>
                                    <strong>{String(value)}</strong>
                                  </p>
                                ))}
                              </div>

                              <div className="browse-stock-details">
                                <div>
                                  <span>Total</span>
                                  <strong>
                                    {formatQuantity(
                                      product.stockQuantity
                                    )}
                                  </strong>
                                </div>

                                <div>
                                  <span>Reserved</span>
                                  <strong>
                                    {formatQuantity(
                                      product.reservedQuantity
                                    )}
                                  </strong>
                                </div>

                                <div>
                                  <span>Available</span>
                                  <strong className="available">
                                    {formatQuantity(
                                      product.availableQuantity
                                    )}
                                  </strong>
                                </div>
                              </div>

                              {product.warehouses?.length > 0 && (
                                <div className="browse-warehouse-list">
                                  <h4>
                                    <FaWarehouse /> Warehouse Stock
                                  </h4>

                                  {product.warehouses.map(
                                    (warehouse, index) => (
                                      <div
                                        className="browse-warehouse-row"
                                        key={
                                          warehouse.warehouseId || index
                                        }
                                      >
                                        <span>
                                          {warehouse.warehouseName}
                                        </span>

                                        <strong>
                                          {formatQuantity(
                                            warehouse.availableQuantity
                                          )}
                                        </strong>
                                      </div>
                                    )
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </>
              ) : null}
            </>
          )}
        </div>
      
    </div>
  );
}