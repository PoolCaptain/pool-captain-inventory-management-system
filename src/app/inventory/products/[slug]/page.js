"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";

import {
  FaArrowLeft,
  FaBoxOpen,
  FaChevronRight,
  FaSearch,
  FaBoxes,
  FaTag,
  FaLayerGroup,
} from "react-icons/fa";

import "./browse.css";

export default function CategoryProductsPage() {
  const params = useParams();
  const slug = params.slug;

  const [category, setCategory] = useState(null);
  const [products, setProducts] = useState([]);
  const [hierarchy, setHierarchy] = useState([]);

  const [subcategories, setSubcategories] = useState([]);
  const [isParentCategory, setIsParentCategory] = useState(false);

  const [selectedPath, setSelectedPath] = useState([]);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!slug) return;

    loadCategory();
  }, [slug]);

  async function loadCategory() {
    try {
      setLoading(true);
      setError("");

      // ======================================
      // LOAD CATEGORIES
      // ======================================

      const categoryResponse = await fetch(
        "/api/inventory/categories?view=browse",
        { cache: "no-store" }
      );
      const categoryData = await categoryResponse.json();

      if (!categoryResponse.ok || !categoryData.success) {
        throw new Error("Unable to load categories.");
      }

      const allCategories = categoryData.categories || [];

      const foundCategory = allCategories.find(
        (item) => item.slug === slug
      );

      if (!foundCategory) {
        throw new Error("Category not found.");
      }

      setCategory(foundCategory);

      // ======================================
      // FIND DIRECT CHILD CATEGORIES
      // ======================================

      const children = allCategories.filter(
        (item) =>
          String(
            item.parentCategory?._id ||
            item.parentCategory ||
            ""
          ) === String(foundCategory._id)
      );

      setIsParentCategory(children.length > 0);

      // ======================================
      // PARENT CATEGORY
      // ONE BATCH API REQUEST
      // ======================================

      if (children.length > 0) {
        const response = await fetch(
          `/api/inventory/category-browse?parentCategory=${foundCategory._id}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load subcategory stock."
          );
        }

        setSubcategories(data.categories || []);

        setProducts([]);
        setHierarchy([]);
        setSelectedPath([]);

        return;
      }

      // ======================================
      // NORMAL CHILD CATEGORY
      // ======================================

      setSubcategories([]);

      const browseResponse = await fetch(
        `/api/inventory/category-browse?category=${foundCategory._id}&includeImages=1`,
        { cache: "no-store" }
      );

      const browseData = await browseResponse.json();

      if (!browseResponse.ok || !browseData.success) {
        throw new Error(
          browseData.message || "Unable to load products."
        );
      }

      setProducts(browseData.products || []);

      const levels = (foundCategory.hierarchy || [])
        .filter(
          (item) =>
            String(item.displayType || "").toUpperCase() !==
            "PRODUCT"
        )
        .sort(
          (a, b) =>
            Number(a.sortOrder || 0) -
            Number(b.sortOrder || 0)
        );

      setHierarchy(levels);

      setSelectedPath([]);
    } catch (err) {
      console.error("CATEGORY PAGE ERROR:", err);

      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  // ======================================
  // STOCK AVAILABILITY
  // ======================================

  function getAvailableStock(product) {
    return Number(product.availableQuantity || 0);
  }

  const availableProducts = useMemo(() => {
    return products.filter(
      (product) => getAvailableStock(product) > 0
    );
  }, [products]);

  // ======================================
  // GET PRODUCT VALUE
  // ======================================

  function getProductValue(product, level) {
    const type = String(level.displayType || "").toUpperCase();
    const key = String(level.key || "").toLowerCase();

    if (type === "BRAND") {
      return product.brand?.name || "";
    }

    if (type === "SERIES") {
      return product.series?.name || "Unassigned";
    }

    if (type === "ATTRIBUTE") {
      const attributes = product.attributes || {};

      if (attributes instanceof Map) {
        return attributes.get(key) || "";
      }

      return attributes[key] || attributes[level.key] || "";
    }

    return "";
  }

  // ======================================
  // ATTRIBUTE DISPLAY FORMAT
  // ======================================

  function getAttributeUnit(level) {
    const label = String(level.label || "").toLowerCase();
    const key = String(level.key || "").toLowerCase();

    if (
      label.includes("horsepower") ||
      label.includes("hp") ||
      key === "hp" ||
      key.includes("horsepower")
    ) {
      return "HP";
    }

    if (
      label.includes("inch") ||
      label.includes("diameter") ||
      key.includes("inch") ||
      key.includes("diameter")
    ) {
      return "Inch";
    }

    if (label.includes("step") || key.includes("step")) {
      return "Steps";
    }

    return "";
  }

  function getGroupDisplayName(value, level) {
    const type = String(level.displayType || "").toUpperCase();

    if (type !== "ATTRIBUTE") {
      return value;
    }

    const unit = getAttributeUnit(level);

    if (!unit) return value;

    const cleanValue = String(value).trim();

    if (cleanValue.toLowerCase().includes(unit.toLowerCase())) {
      return cleanValue;
    }

    return `${cleanValue} ${unit}`;
  }

  // ======================================
  // FILTER PRODUCTS BY SELECTED PATH
  // ======================================

  const filteredProducts = useMemo(() => {
    return availableProducts.filter((product) =>
      hierarchy.every((level, index) => {
        if (selectedPath[index] === undefined) return true;

        return (
          String(getProductValue(product, level)) ===
          String(selectedPath[index])
        );
      })
    );
  }, [availableProducts, hierarchy, selectedPath]);

  const currentLevel = hierarchy[selectedPath.length];

  // ======================================
  // HIERARCHY GROUPS
  // ======================================

  const groups = useMemo(() => {
    if (!currentLevel) return [];

    const grouped = new Map();

    filteredProducts.forEach((product) => {
      const value = getProductValue(product, currentLevel);

      if (!value) return;

      if (!grouped.has(value)) {
        grouped.set(value, {
          name: value,
          productCount: 0,
          totalStock: 0,
          reservedStock: 0,
          availableStock: 0,
        });
      }

      const group = grouped.get(value);

      group.productCount += 1;
      group.totalStock += Number(product.stockQuantity || 0);
      group.reservedStock += Number(product.reservedQuantity || 0);
      group.availableStock += Number(product.availableQuantity || 0);
    });

    return Array.from(grouped.values())
      .filter((group) => group.availableStock > 0)
      .sort((a, b) =>
        a.name.localeCompare(b.name, undefined, {
          numeric: true,
          sensitivity: "base",
        })
      );
  }, [filteredProducts, currentLevel]);

  // ======================================
  // INDIVIDUAL PRODUCTS
  // ======================================

  const displayedProducts = useMemo(() => {
    if (currentLevel) return [];

    return filteredProducts.filter((product) => {
      const query = search.toLowerCase();

      if (!query) return true;

      return [
        product.name,
        product.sku,
        product.brand?.name,
        product.series?.name,
      ]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(query)
        );
    });
  }, [filteredProducts, currentLevel, search]);

  // ======================================
  // STOCK SUMMARY
  // ======================================

  const childTotalProducts = subcategories.reduce(
    (total, item) => total + item.productCount,
    0
  );

  const childTotalStock = subcategories.reduce(
    (total, item) => total + item.totalStock,
    0
  );

  const childReservedStock = subcategories.reduce(
    (total, item) => total + item.reservedStock,
    0
  );

  const childAvailableStock = subcategories.reduce(
    (total, item) => total + item.availableStock,
    0
  );

  const totalStock = filteredProducts.reduce(
    (total, product) =>
      total + Number(product.stockQuantity || 0),
    0
  );

  const totalReserved = filteredProducts.reduce(
    (total, product) =>
      total + Number(product.reservedQuantity || 0),
    0
  );

  const totalAvailable = filteredProducts.reduce(
    (total, product) =>
      total + Number(product.availableQuantity || 0),
    0
  );

  // ======================================
  // NAVIGATION
  // ======================================

  function openGroup(groupName) {
    setSelectedPath((previous) => [
      ...previous,
      groupName,
    ]);

    setSearch("");
  }

  function goToLevel(index) {
    setSelectedPath((previous) =>
      previous.slice(0, index)
    );

    setSearch("");
  }

  function getLevelIcon(level) {
    const type = String(level.displayType || "").toUpperCase();

    if (type === "BRAND") return <FaTag />;
    if (type === "SERIES") return <FaBoxes />;

    return <FaBoxOpen />;
  }

  // ======================================
  // LOADING AND ERROR
  // ======================================

  if (loading) {
    return (
      <div className="browse-loading">
        <div className="browse-spinner"></div>
        <p>Loading inventory...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="browse-error">
        <FaBoxOpen />
        <h2>Unable to load category</h2>
        <p>{error}</p>

        <Link href="/inventory/products">
          Back to Products
        </Link>
      </div>
    );
  }

  // ======================================
  // PARENT CATEGORY VIEW
  // ======================================

  if (isParentCategory) {
    return (
      <div className="browse-page">

        <div className="browse-heading">
          <div>
            <div className="browse-breadcrumb">
              <Link href="/inventory">Dashboard</Link>
              <span>/</span>
              <Link href="/inventory/products">Products</Link>
              <span>/</span>
              <strong>{category?.name}</strong>
            </div>

            <h1>{category?.name}</h1>

            <p>
              Browse subcategories and their inventory quantities.
            </p>
          </div>

          <Link
            href="/inventory/products"
            className="browse-back-button"
          >
            <FaArrowLeft />
            All Products
          </Link>
        </div>

        <div className="browse-stats">

          <div className="browse-stat-card">
            <div className="browse-stat-icon">
              <FaLayerGroup />
            </div>

            <div>
              <span>Subcategories</span>
              <strong>{subcategories.length}</strong>
            </div>
          </div>

          <div className="browse-stat-card">
            <div className="browse-stat-icon blue">
              <FaBoxOpen />
            </div>

            <div>
              <span>Total Products</span>
              <strong>{childTotalProducts}</strong>
            </div>
          </div>

          <div className="browse-stat-card">
            <div className="browse-stat-icon orange">
              <FaTag />
            </div>

            <div>
              <span>Total Stock</span>
              <strong>{childTotalStock}</strong>
            </div>
          </div>

          <div className="browse-stat-card">
            <div className="browse-stat-icon green">
              <FaBoxes />
            </div>

            <div>
              <span>Available Stock</span>
              <strong>{childAvailableStock}</strong>
            </div>
          </div>

        </div>

        <div className="browse-content">

          <div className="browse-section-heading">
            <div>
              <h2>{category?.name} Categories</h2>

              <p>
                Select a subcategory to view its products, brands and specifications.
              </p>
            </div>

            <span className="browse-count">
              {subcategories.length} Categories
            </span>
          </div>

          {subcategories.length === 0 ? (

            <div className="browse-empty">
              <FaBoxOpen />
              <h3>No Subcategories Found</h3>
              <p>
                Add subcategories under this parent category in Category Management.
              </p>
            </div>

          ) : (

            <div className="browse-group-grid">

              {subcategories.map((child) => (

                <Link
                  href={`/inventory/products/${child.slug}`}
                  className="browse-group-card browse-subcategory-card"
                  key={child._id}
                >

                  <div className="browse-group-top">
                    <div className="browse-group-icon">
                      <FaLayerGroup />
                    </div>

                    <FaChevronRight className="browse-group-arrow" />
                  </div>

                  <div className="browse-group-info">
                    <h3>{child.name}</h3>

                    <p>
                      {child.productCount} Products
                    </p>
                  </div>

                  <div className="browse-quantity-grid">

                    <div className="browse-quantity-item">
                      <span>Total Stock</span>
                      <strong>{child.totalStock}</strong>
                    </div>

                    <div className="browse-quantity-item reserved">
                      <span>Reserved</span>
                      <strong>{child.reservedStock}</strong>
                    </div>

                    <div className="browse-quantity-item available">
                      <span>Available</span>
                      <strong>{child.availableStock}</strong>
                    </div>

                  </div>

                  <div className="browse-subcategory-footer">
                    Open Category <FaChevronRight />
                  </div>

                </Link>

              ))}

            </div>

          )}

        </div>

      </div>
    );
  }

  // ======================================
  // NO AVAILABLE STOCK
  // ======================================

  if (availableProducts.length === 0) {
    return (
      <div className="browse-page">

        <div className="browse-heading">
          <div>
            <div className="browse-breadcrumb">
              <Link href="/inventory">Dashboard</Link>
              <span>/</span>
              <Link href="/inventory/products">Products</Link>
              <span>/</span>
              <strong>{category?.name}</strong>
            </div>

            <h1>{category?.name}</h1>

            <p>
              Browse products and monitor inventory quantities.
            </p>
          </div>

          <Link
            href="/inventory/products"
            className="browse-back-button"
          >
            <FaArrowLeft />
            All Products
          </Link>
        </div>

        <div className="browse-empty">
          <FaBoxOpen />
          <h3>No Products Available</h3>
          <p>
            There are currently no products with available stock
            in this category.
          </p>
        </div>

      </div>
    );
  }

  // ======================================
  // NORMAL CHILD CATEGORY VIEW
  // ======================================

  return (
    <div className="browse-page">

      <div className="browse-heading">
        <div>
          <div className="browse-breadcrumb">
            <Link href="/inventory">Dashboard</Link>
            <span>/</span>
            <Link href="/inventory/products">Products</Link>
            <span>/</span>
            <strong>{category?.name}</strong>
          </div>

          <h1>{category?.name}</h1>

          <p>
            Browse products and monitor inventory quantities.
          </p>
        </div>

        <Link
          href="/inventory/products"
          className="browse-back-button"
        >
          <FaArrowLeft />
          All Products
        </Link>
      </div>

      <div className="browse-stats">

        <div className="browse-stat-card">
          <div className="browse-stat-icon">
            <FaBoxOpen />
          </div>

          <div>
            <span>Total Products</span>
            <strong>{filteredProducts.length}</strong>
          </div>
        </div>

        <div className="browse-stat-card">
          <div className="browse-stat-icon blue">
            <FaBoxes />
          </div>

          <div>
            <span>Total Stock</span>
            <strong>{totalStock}</strong>
          </div>
        </div>

        <div className="browse-stat-card">
          <div className="browse-stat-icon orange">
            <FaTag />
          </div>

          <div>
            <span>Reserved Stock</span>
            <strong>{totalReserved}</strong>
          </div>
        </div>

        <div className="browse-stat-card">
          <div className="browse-stat-icon green">
            <FaBoxes />
          </div>

          <div>
            <span>Available Stock</span>
            <strong>{totalAvailable}</strong>
          </div>
        </div>

      </div>

      <div className="browse-navigation">

        <button
          className={
            selectedPath.length === 0
              ? "browse-nav-active"
              : ""
          }
          onClick={() => goToLevel(0)}
        >
          {category?.name}
        </button>

        {selectedPath.map((item, index) => (
          <div className="browse-nav-item" key={index}>
            <FaChevronRight />

            <button
              className={
                index === selectedPath.length - 1
                  ? "browse-nav-active"
                  : ""
              }
              onClick={() => goToLevel(index + 1)}
            >
              {getGroupDisplayName(item, hierarchy[index])}
            </button>
          </div>
        ))}

      </div>

      {currentLevel ? (

        <div className="browse-content">

          <div className="browse-section-heading">
            <div>
              <h2>Select {currentLevel.label}</h2>

              <p>
                Choose an option to view its inventory.
              </p>
            </div>

            <span className="browse-count">
              {groups.length} Options
            </span>
          </div>

          {groups.length === 0 ? (

            <div className="browse-empty">
              <FaBoxOpen />
              <h3>No Products Available</h3>
              <p>
                No products with available stock were found at this level.
              </p>
            </div>

          ) : (

            <div className="browse-group-grid">

              {groups.map((group) => (

                <button
                  className="browse-group-card"
                  key={group.name}
                  onClick={() => openGroup(group.name)}
                >

                  <div className="browse-group-top">
                    <div className="browse-group-icon">
                      {getLevelIcon(currentLevel)}
                    </div>

                    <FaChevronRight className="browse-group-arrow" />
                  </div>

                  <div className="browse-group-info">
                    <h3>
                      {getGroupDisplayName(group.name, currentLevel)}
                    </h3>

                    <p>
                      {group.productCount} Products
                    </p>
                  </div>

                  <div className="browse-quantity-grid">

                    <div className="browse-quantity-item">
                      <span>Total Stock</span>
                      <strong>{group.totalStock}</strong>
                    </div>

                    <div className="browse-quantity-item reserved">
                      <span>Reserved</span>
                      <strong>{group.reservedStock}</strong>
                    </div>

                    <div className="browse-quantity-item available">
                      <span>Available</span>
                      <strong>{group.availableStock}</strong>
                    </div>

                  </div>

                </button>

              ))}

            </div>

          )}

        </div>

      ) : (

        <div className="browse-content">

          <div className="browse-section-heading">
            <div>
              <h2>Individual Products</h2>

              <p>
                Product details and current stock quantities.
              </p>
            </div>

            <span className="browse-count">
              {displayedProducts.length} Products
            </span>
          </div>

          <div className="browse-search">
            <FaSearch />

            <input
              type="text"
              placeholder="Search product, SKU, brand or series..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
          </div>

          {displayedProducts.length === 0 ? (

            <div className="browse-empty">
              <FaBoxOpen />
              <h3>No Products Available</h3>
              <p>
                There are no products with available stock in this selection.
              </p>
            </div>

          ) : (

            <div className="browse-product-grid">

              {displayedProducts.map((product) => (

                <div
                  className="browse-product-card"
                  key={product._id}
                >

                  <div className="browse-product-image">

                    {product.image?.url ? (
                      <Image
                        src={product.image.url}
                        alt={product.name}
                        width={180}
                        height={180}
                        sizes="(max-width: 600px) 100px, 180px"
                        unoptimized
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "contain",
                        }}
                      />
                    ) : (
                      <FaBoxOpen />
                    )}

                  </div>

                  <div className="browse-product-details">

                    <span className="browse-product-brand">
                      {product.brand?.name || "No Brand"}
                    </span>

                    <h3>{product.name}</h3>

                    <p>SKU: {product.sku}</p>

                    {product.series?.name && (
                      <p>Series: {product.series.name}</p>
                    )}

                    <div className="browse-product-stock">

                      <div>
                        <span>Total Stock</span>
                        <strong>
                          {product.stockQuantity || 0}
                        </strong>
                      </div>

                      <div>
                        <span>Reserved</span>
                        <strong>
                          {product.reservedQuantity || 0}
                        </strong>
                      </div>

                      <div>
                        <span>Available</span>
                        <strong className="stock-available">
                          {product.availableQuantity || 0}
                        </strong>
                      </div>

                    </div>

                    <span
                      className={
                        product.status === "ACTIVE"
                          ? "browse-status active"
                          : "browse-status inactive"
                      }
                    >
                      {product.status}
                    </span>

                  </div>

                </div>

              ))}

            </div>

          )}

        </div>

      )}

    </div>
  );
}