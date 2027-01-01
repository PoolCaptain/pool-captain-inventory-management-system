"use client";

import { useEffect, useMemo, useState } from "react";

import {
  FaPlus,
  FaSearch,
  FaBox,
  FaTimes,
  FaEdit,
  FaTag,
  FaLayerGroup,
  FaImage,
  FaTrash,
  FaUpload,
} from "react-icons/fa";

import "./products.css";

const initialForm = {
  name: "",
  sku: "",
  category: "",
  subcategory: "",
  brand: "",
  series: "",
  attributes: {},
  unit: "PCS",
  minimumStock: "0",
  description: "",
  status: "ACTIVE",
};

function getParentId(category) {
  if (!category?.parentCategory) return "";

  if (typeof category.parentCategory === "object") {
    return category.parentCategory._id || "";
  }

  return String(category.parentCategory);
}

export default function ProductsClient({ initialData }) {
  const [products, setProducts] = useState(
    initialData?.products || []
  );

  const [categories, setCategories] = useState(
    initialData?.categories || []
  );

  const [brands, setBrands] = useState(
    initialData?.brands || []
  );

  const [series, setSeries] = useState([]);

  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState("");

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [removeImage, setRemoveImage] = useState(false);

  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  // Initial data is already available from the server.
  // Loading is used only during subsequent refreshes.
  const [loading, setLoading] = useState(false);

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ======================================
  // IMAGE PREVIEW CLEANUP
  // ======================================

  useEffect(() => {
    return () => {
      if (imagePreview?.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  function clearImageSelection() {
    setImageFile(null);
    setImagePreview("");
    setRemoveImage(false);
  }

  function handleImageChange(e) {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Only JPG, PNG and WEBP images are allowed.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Product image must be smaller than 5 MB.");
      e.target.value = "";
      return;
    }

    setError("");
    setImageFile(file);
    setRemoveImage(false);
    setImagePreview(URL.createObjectURL(file));
  }

  function handleRemoveImage() {
    setImageFile(null);
    setImagePreview("");
    setRemoveImage(true);
  }

  // ======================================
  // CATEGORY HELPERS
  // ======================================

  const mainCategories = useMemo(() => {
    return categories.filter(
      (category) => !getParentId(category)
    );
  }, [categories]);

  const selectedCategory = categories.find(
    (item) => item._id === form.category
  );

  const childCategories = useMemo(() => {
    if (!form.category) return [];

    return categories.filter(
      (category) => getParentId(category) === form.category
    );
  }, [categories, form.category]);

  const effectiveCategoryId =
    form.subcategory || form.category;

  const effectiveCategory = categories.find(
    (item) => item._id === effectiveCategoryId
  );

  const selectedBrand = brands.find(
    (item) => item._id === form.brand
  );

  // ======================================
  // AUTOMATIC PRODUCT NAME AND SKU
  // ======================================

  function getCode(value) {
    return String(value || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "");
  }

  function getShortCode(value) {
    const words = String(value || "")
      .trim()
      .toUpperCase()
      .split(/[^A-Z0-9]+/)
      .filter(Boolean);

    if (!words.length) return "";

    if (words.length === 1) {
      return words[0].substring(0, 3);
    }

    return words.map((word) => word[0]).join("");
  }

  const generatedProduct = useMemo(() => {
    const selectedSeries = series.find(
      (item) => item._id === form.series
    );

    const categoryName = effectiveCategory?.name || "";
    const brandName = selectedBrand?.name || "";
    const seriesName = selectedSeries?.name || "";

    const attributeValues = Object.values(
      form.attributes || {}
    )
      .map((value) => String(value || "").trim())
      .filter(Boolean);

    const productName = [
      categoryName,
      brandName,
      seriesName,
      ...attributeValues,
    ]
      .filter(Boolean)
      .join(" ");

    const skuParts = [
      getShortCode(categoryName),
      getShortCode(brandName),
      getCode(seriesName),
      ...attributeValues.map((value) => getCode(value)),
    ].filter(Boolean);

    return {
      name: productName,
      sku: skuParts.join("-"),
    };
  }, [
    effectiveCategory,
    selectedBrand,
    series,
    form.series,
    form.attributes,
  ]);

  // ======================================
  // REFRESH DATA AFTER CREATE / EDIT / DELETE
  // ======================================

  async function loadInitialData() {
    try {
      setLoading(true);
      setError("");

      const [productRes, categoryRes, brandRes] =
        await Promise.all([
          fetch("/api/inventory/products", {
            cache: "no-store",
          }),

          fetch("/api/inventory/categories", {
            cache: "no-store",
          }),

          fetch("/api/inventory/brands", {
            cache: "no-store",
          }),
        ]);

      const [productData, categoryData, brandData] =
        await Promise.all([
          productRes.json(),
          categoryRes.json(),
          brandRes.json(),
        ]);

      if (!productRes.ok || !productData.success) {
        throw new Error(
          productData.message || "Unable to load products."
        );
      }

      if (!categoryRes.ok || !categoryData.success) {
        throw new Error(
          categoryData.message || "Unable to load categories."
        );
      }

      if (!brandRes.ok || !brandData.success) {
        throw new Error(
          brandData.message || "Unable to load brands."
        );
      }

      setProducts(productData.products || []);
      setCategories(categoryData.categories || []);
      setBrands(brandData.brands || []);
    } catch (err) {
      setError(
        err.message || "Unable to load inventory data."
      );
    } finally {
      setLoading(false);
    }
  }

  // ======================================
  // DYNAMIC ATTRIBUTES
  // ======================================

  const attributeFields = useMemo(() => {
    return (effectiveCategory?.hierarchy || []).filter(
      (item) =>
        String(item.displayType || "").toLowerCase() ===
        "attribute"
    );
  }, [effectiveCategory]);

  // ======================================
  // LOAD SERIES
  // ======================================

  async function loadSeries(categoryId, brandId) {
    setSeries([]);

    if (!categoryId || !brandId) return [];

    try {
      const params = new URLSearchParams({
        category: categoryId,
        brand: brandId,
      });

      const response = await fetch(
        `/api/inventory/series?${params.toString()}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load series."
        );
      }

      const loadedSeries = data.series || [];

      setSeries(loadedSeries);

      return loadedSeries;
    } catch (err) {
      setError(err.message);
      return [];
    }
  }

  // ======================================
  // CATEGORY SELECTION
  // ======================================

  function handleCategoryChange(e) {
    const categoryId = e.target.value;

    setForm((previous) => ({
      ...previous,
      category: categoryId,
      subcategory: "",
      series: "",
      attributes: {},
    }));

    setSeries([]);
  }

  function handleSubcategoryChange(e) {
    const subcategoryId = e.target.value;

    setForm((previous) => ({
      ...previous,
      subcategory: subcategoryId,
      series: "",
      attributes: {},
    }));

    setSeries([]);
  }

  // ======================================
  // BRAND SELECTION
  // ======================================

  function handleBrandChange(e) {
    const brandId = e.target.value;

    setForm((previous) => ({
      ...previous,
      brand: brandId,
      series: "",
    }));

    setSeries([]);

    if (effectiveCategoryId && brandId) {
      loadSeries(effectiveCategoryId, brandId);
    }
  }

  // ======================================
  // FORM HANDLING
  // ======================================

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleAttributeChange(key, value) {
    setForm((previous) => ({
      ...previous,
      attributes: {
        ...previous.attributes,
        [key]: value,
      },
    }));
  }

  function resetForm() {
    setEditingId("");
    setForm(initialForm);
    setSeries([]);
    clearImageSelection();
  }

  function openModal() {
    resetForm();
    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;

    setModalOpen(false);
    resetForm();
    setError("");
  }

  // ======================================
  // EDIT PRODUCT
  // ======================================

  async function handleEdit(product) {
    setError("");
    setSuccess("");

    const actualCategoryId =
      product.category?._id || product.category || "";

    const actualCategory = categories.find(
      (item) => item._id === actualCategoryId
    );

    if (!actualCategory) {
      setError(
        "Unable to identify this product's category."
      );
      return;
    }

    const parentId = getParentId(actualCategory);

    const mainCategoryId =
      parentId || actualCategoryId;

    const subcategoryId =
      parentId ? actualCategoryId : "";

    const brandId =
      product.brand?._id || product.brand || "";

    const seriesId =
      product.series?._id || product.series || "";

    setEditingId(product._id);

    setForm({
      ...initialForm,
      name: product.name || "",
      sku: product.sku || "",
      category: mainCategoryId,
      subcategory: subcategoryId,
      brand: brandId,
      series: "",
      attributes: product.attributes || {},
      unit: product.unit || "PCS",
      minimumStock: String(
        product.minimumStock ?? 0
      ),
      description: product.description || "",
      status: product.status || "ACTIVE",
    });

    setImageFile(null);
    setImagePreview(product.image?.url || "");
    setRemoveImage(false);

    setModalOpen(true);

    const loadedSeries = await loadSeries(
      actualCategoryId,
      brandId
    );

    setForm((previous) => ({
      ...previous,
      series: loadedSeries.some(
        (item) => item._id === seriesId
      )
        ? seriesId
        : "",
    }));
  }

  // ======================================
  // SAVE PRODUCT
  // ======================================

  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!effectiveCategoryId || !form.brand) {
      setError("Please select category and brand.");
      return;
    }

    if (!generatedProduct.name.trim()) {
      setError("Unable to generate product name.");
      return;
    }

    if (!generatedProduct.sku.trim()) {
      setError("Unable to generate SKU.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        name: generatedProduct.name,
        sku: generatedProduct.sku,
        category: effectiveCategoryId,
        brand: form.brand,
        series: form.series || null,
        attributes: form.attributes,
        unit: form.unit,
        minimumStock: Number(form.minimumStock),
        description: form.description.trim(),
        status: form.status,
      };

      const formData = new FormData();

      formData.append(
        "payload",
        JSON.stringify(
          editingId
            ? { ...payload, id: editingId }
            : payload
        )
      );

      formData.append(
        "removeImage",
        String(removeImage)
      );

      if (imageFile) {
        formData.append("image", imageFile);
      }

      const response = await fetch(
        "/api/inventory/products",
        {
          method: editingId ? "PUT" : "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to save product."
        );
      }

      setSuccess(
        editingId
          ? "Product updated successfully."
          : "Product created successfully."
      );

      setModalOpen(false);
      resetForm();

      await loadInitialData();
    } catch (err) {
      setError(
        err.message || "Unable to save product."
      );
    } finally {
      setSaving(false);
    }
  }

  // ======================================
  // DELETE / ARCHIVE PRODUCT
  // ======================================

  async function handleDelete(product) {
    const confirmed = window.confirm(
      `Archive "${product.name}"?\n\nThe product will become inactive. Existing stock transactions, inventory history and product image will be preserved.`
    );

    if (!confirmed) return;

    try {
      setDeletingId(product._id);
      setError("");
      setSuccess("");

      const response = await fetch(
        "/api/inventory/products",
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            id: product._id,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to archive product."
        );
      }

      setSuccess("Product archived successfully.");

      await loadInitialData();
    } catch (err) {
      setError(
        err.message || "Unable to archive product."
      );
    } finally {
      setDeletingId("");
    }
  }

  // ======================================
  // SEARCH
  // ======================================

  const filteredProducts = products.filter((product) => {
    const searchValue = search.toLowerCase();

    return (
      product.name?.toLowerCase().includes(searchValue) ||
      product.sku?.toLowerCase().includes(searchValue) ||
      product.brand?.name?.toLowerCase().includes(searchValue) ||
      product.category?.name?.toLowerCase().includes(searchValue)
    );
  });

  const activeCount = products.filter(
    (product) => product.status === "ACTIVE"
  ).length;

  const inactiveCount = products.filter(
    (product) => product.status === "INACTIVE"
  ).length;

  // ======================================
  // RENDER
  // ======================================

  return (
    <div className="products-page">

      <div className="products-heading">
        <div>
          <div className="products-breadcrumb">
            Inventory <span>/</span> Management <span>/</span> Products
          </div>

          <h1>Product Management</h1>

          <p>
            Manage your swimming pool products and specifications.
          </p>
        </div>

        <button
          className="products-add-button"
          onClick={openModal}
        >
          <FaPlus />
          Add Product
        </button>
      </div>

      {success && (
        <div className="products-success">{success}</div>
      )}

      {error && !modalOpen && (
        <div className="products-error">{error}</div>
      )}

      <div className="products-stats">

        <div className="products-stat-card">
          <div className="products-stat-icon">
            <FaBox />
          </div>
          <div>
            <span>Total Products</span>
            <strong>{products.length}</strong>
          </div>
        </div>

        <div className="products-stat-card">
          <div className="products-stat-icon active-icon">
            <FaLayerGroup />
          </div>
          <div>
            <span>Active Products</span>
            <strong>{activeCount}</strong>
          </div>
        </div>

        <div className="products-stat-card">
          <div className="products-stat-icon inactive-icon">
            <FaTag />
          </div>
          <div>
            <span>Inactive Products</span>
            <strong>{inactiveCount}</strong>
          </div>
        </div>

      </div>

      <div className="products-table-card">

        <div className="products-toolbar">
          <div className="products-search">
            <FaSearch />
            <input
              type="text"
              placeholder="Search product, SKU, brand or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="products-table-wrapper">

          <table className="products-table">

            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Brand</th>
                <th>Series</th>
                <th>Unit</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan="8" className="products-empty">
                    Loading products...
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan="8" className="products-empty">
                    <FaBox />
                    <strong>No products found</strong>
                    <span>
                      Click Add Product to register your first product.
                    </span>
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => (
                  <tr key={product._id}>

                    <td>
                      <div className="products-name-cell">
                        <div className="products-logo">
                          {product.image?.url ? (
                            <img
                              src={product.image.url}
                              alt={product.name}
                            />
                          ) : (
                            <FaBox />
                          )}
                        </div>

                        <strong>{product.name}</strong>
                      </div>
                    </td>

                    <td>{product.sku}</td>

                    <td>{product.category?.name || "—"}</td>

                    <td>{product.brand?.name || "—"}</td>

                    <td>{product.series?.name || "—"}</td>

                    <td>{product.unit || "PCS"}</td>

                    <td>
                      <span
                        className={`products-status ${
                          product.status === "ACTIVE"
                            ? "active"
                            : "inactive"
                        }`}
                      >
                        {product.status}
                      </span>
                    </td>

                    <td>
                      <div className="products-actions">

                        <button
                          type="button"
                          className="products-edit-button"
                          title="Edit Product"
                          onClick={() => handleEdit(product)}
                        >
                          <FaEdit />
                        </button>

                        <button
                          type="button"
                          className="products-delete-button"
                          title="Archive Product"
                          onClick={() => handleDelete(product)}
                          disabled={deletingId === product._id}
                        >
                          <FaTrash />
                        </button>

                      </div>
                    </td>

                  </tr>
                ))
              )}

            </tbody>

          </table>

        </div>

        <div className="products-table-footer">
          Showing {filteredProducts.length} of {products.length} products
        </div>

      </div>

      {/* ADD / EDIT PRODUCT MODAL */}

      {modalOpen && (
        <div
          className="products-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >

          <div className="products-modal">

            <div className="products-modal-header">
              <div>
                <h2>
                  {editingId ? "Edit Product" : "Add New Product"}
                </h2>

                <p>
                  Enter product information and specifications.
                </p>
              </div>

              <button
                type="button"
                className="products-close-button"
                onClick={closeModal}
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <h3 className="products-section-title">
                Product Information
              </h3>

              <div className="products-form-grid">

                {/* MAIN CATEGORY */}

                <div className="products-form-group">
                  <label>Main Category *</label>

                  <select
                    value={form.category}
                    onChange={handleCategoryChange}
                    required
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

                {/* SUBCATEGORY */}

                {childCategories.length > 0 && (
                  <div className="products-form-group">
                    <label>Subcategory *</label>

                    <select
                      value={form.subcategory}
                      onChange={handleSubcategoryChange}
                      required
                    >
                      <option value="">Select Subcategory</option>

                      {childCategories.map((category) => (
                        <option
                          key={category._id}
                          value={category._id}
                        >
                          {category.name}
                        </option>
                      ))}
                    </select>

                    <small>
                      Parent category: {selectedCategory?.name}.
                      The parent is for reference; the product will be
                      assigned to the selected subcategory.
                    </small>
                  </div>
                )}

                {/* BRAND */}

                <div className="products-form-group">
                  <label>Brand *</label>

                  <select
                    value={form.brand}
                    onChange={handleBrandChange}
                    required
                  >
                    <option value="">Select Brand</option>

                    {brands.map((brand) => (
                      <option key={brand._id} value={brand._id}>
                        {brand.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* SERIES */}

                <div className="products-form-group">
                  <label>Series</label>

                  <select
                    name="series"
                    value={form.series}
                    onChange={handleChange}
                    disabled={!effectiveCategoryId || !form.brand}
                  >
                    <option value="">No Series / Select Series</option>

                    {series.map((item) => (
                      <option key={item._id} value={item._id}>
                        {item.name}
                      </option>
                    ))}
                  </select>

                  <small>
                    Series are filtered by selected category and brand.
                  </small>
                </div>

                {/* PRODUCT NAME */}

                <div className="products-form-group">
                  <label>Product Name (Automatic)</label>

                  <input
                    value={generatedProduct.name}
                    placeholder="Automatically generated from product details"
                    readOnly
                  />
                </div>

                {/* SKU */}

                <div className="products-form-group">
                  <label>SKU (Automatic)</label>

                  <input
                    value={generatedProduct.sku}
                    placeholder="Automatically generated SKU"
                    readOnly
                  />
                </div>

                {/* UNIT */}

                <div className="products-form-group">
                  <label>Unit</label>

                  <select
                    name="unit"
                    value={form.unit}
                    onChange={handleChange}
                  >
                    <option value="PCS">Pieces (PCS)</option>
                    <option value="SET">Set</option>
                    <option value="BOX">Box</option>
                    <option value="MTR">Meter</option>
                    <option value="KG">Kilogram</option>
                    <option value="LTR">Litre</option>
                  </select>
                </div>

              </div>

              {/* DYNAMIC ATTRIBUTES */}

              {attributeFields.length > 0 && (
                <>
                  <h3 className="products-section-title">
                    Product Specifications
                  </h3>

                  <div className="products-form-grid">

                    {attributeFields.map((field, index) => {
                      const key =
                        field.key ||
                        field.label?.toLowerCase().replace(
                          /[^a-z0-9]+/g,
                          "_"
                        ) ||
                        `attribute_${index}`;

                      return (
                        <div
                          className="products-form-group"
                          key={key}
                        >
                          <label>{field.label}</label>

                          <input
                            value={form.attributes[key] || ""}
                            onChange={(e) =>
                              handleAttributeChange(
                                key,
                                e.target.value
                              )
                            }
                            placeholder={`Enter ${field.label}`}
                          />
                        </div>
                      );
                    })}

                  </div>
                </>
              )}

              {/* STOCK SETTINGS */}

              <h3 className="products-section-title">
                Stock Settings
              </h3>

              <div className="products-form-grid">

                <div className="products-form-group">
                  <label>Minimum Stock Alert</label>

                  <input
                    type="number"
                    min="0"
                    step="1"
                    name="minimumStock"
                    value={form.minimumStock}
                    onChange={handleChange}
                  />
                </div>

                <div className="products-form-group">
                  <label>Status</label>

                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </div>

              </div>

              {/* PRODUCT IMAGE */}

              <h3 className="products-section-title">
                Product Image
              </h3>

              <div className="products-form-group">

                <label>Upload Product Image</label>

                <div className="products-upload-area">

                  <input
                    id="product-image-upload"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageChange}
                    disabled={saving}
                  />

                  <label
                    htmlFor="product-image-upload"
                    className="products-upload-button"
                  >
                    <FaUpload />
                    {imageFile
                      ? "Choose Another Image"
                      : "Choose Image"}
                  </label>

                  <div className="products-upload-info">
                    JPG, PNG or WEBP. Maximum file size: 5 MB.
                  </div>

                </div>

                {imagePreview && !removeImage && (
                  <div className="products-image-preview">

                    <div className="products-image-preview-frame">
                      <img
                        src={imagePreview}
                        alt="Product preview"
                      />
                    </div>

                    <div className="products-image-preview-details">
                      <strong>
                        {imageFile
                          ? imageFile.name
                          : "Current Product Image"}
                      </strong>

                      <small>
                        {imageFile
                          ? `${(imageFile.size / 1024).toFixed(1)} KB`
                          : "Existing image stored in AWS S3"}
                      </small>

                      <button
                        type="button"
                        className="products-remove-image-button"
                        onClick={handleRemoveImage}
                        disabled={saving}
                      >
                        <FaTrash />
                        Remove Image
                      </button>
                    </div>

                  </div>
                )}

                {removeImage && (
                  <div className="products-image-removed">
                    <FaImage />
                    <span>
                      Image will be removed when you save the product.
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        setRemoveImage(false);
                        setImagePreview("");
                      }}
                    >
                      Cancel Removal
                    </button>
                  </div>
                )}

              </div>

              {/* DESCRIPTION */}

              <div className="products-form-group">
                <label>Description</label>

                <textarea
                  name="description"
                  rows="3"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Enter product description..."
                />
              </div>

              {error && (
                <div className="products-error">{error}</div>
              )}

              <div className="products-modal-actions">

                <button
                  type="button"
                  className="products-cancel-button"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="products-save-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Product"
                    : "Save Product"}
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

    </div>
  );
}