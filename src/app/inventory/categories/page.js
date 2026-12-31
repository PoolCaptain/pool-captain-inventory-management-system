"use client";

import { useEffect, useMemo, useState } from "react";

import {
  FaPlus,
  FaSearch,
  FaLayerGroup,
  FaTimes,
  FaTrash,
  FaEdit,
  FaSave,
  FaArrowUp,
  FaArrowDown,
  FaSitemap,
  FaFolder,
  FaFolderOpen,
  FaChevronRight,
  FaBoxes,
} from "react-icons/fa";

import "./categories.css";

const defaultForm = {
  name: "",
  description: "",
  parentCategory: "",
  sortOrder: 0,
  status: "ACTIVE",
  hierarchy: [
    {
      key: "attribute",
      label: "",
      displayType: "ATTRIBUTE",
      sortOrder: 0,
    },
    {
      key: "brand",
      label: "Brand",
      displayType: "BRAND",
      sortOrder: 1,
    },
    {
      key: "series",
      label: "Series",
      displayType: "SERIES",
      sortOrder: 2,
    },
    {
      key: "product",
      label: "Product",
      displayType: "PRODUCT",
      sortOrder: 3,
    },
  ],
};

function generateAttributeKey(label) {
  return label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function prepareHierarchy(hierarchy = []) {
  return [...hierarchy]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((item, index) => ({
      key:
        item.displayType === "ATTRIBUTE"
          ? generateAttributeKey(item.label) || `attribute_${index}`
          : item.displayType.toLowerCase(),

      label: item.label || "",
      displayType: item.displayType,
      sortOrder: index,
    }));
}

function getParentId(category) {
  return String(
    category?.parentCategory?._id ||
      category?.parentCategory ||
      ""
  );
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState("");

  const [form, setForm] = useState(defaultForm);

  const fetchCategories = async () => {
    try {
      setLoading(true);

      const response = await fetch("/api/inventory/categories", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load categories.");
      }

      setCategories(data.categories || []);
    } catch (error) {
      console.error("Categories loading error:", error);
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const resetForm = () => {
    setForm({
      ...defaultForm,
      hierarchy: defaultForm.hierarchy.map((item) => ({ ...item })),
    });

    setEditingId(null);
  };

  const openAddModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (category) => {
    setEditingId(category._id);

    setForm({
      name: category.name || "",
      description: category.description || "",
      parentCategory: getParentId(category),
      sortOrder: category.sortOrder || 0,
      status: category.status || "ACTIVE",
      hierarchy: prepareHierarchy(category.hierarchy || []),
    });

    setShowModal(true);
  };

  const updateHierarchy = (index, field, value) => {
    setForm((prev) => {
      const updated = [...prev.hierarchy];

      updated[index] = {
        ...updated[index],
        [field]: value,
      };

      if (field === "displayType") {
        updated[index].key =
          value === "ATTRIBUTE"
            ? generateAttributeKey(updated[index].label) ||
              `attribute_${index}`
            : value.toLowerCase();
      }

      if (field === "label" && updated[index].displayType === "ATTRIBUTE") {
        updated[index].key =
          generateAttributeKey(value) || `attribute_${index}`;
      }

      return {
        ...prev,
        hierarchy: updated,
      };
    });
  };

  const addHierarchyLevel = () => {
    setForm((prev) => ({
      ...prev,
      hierarchy: [
        ...prev.hierarchy,
        {
          key: `attribute_${prev.hierarchy.length}`,
          label: "",
          displayType: "ATTRIBUTE",
          sortOrder: prev.hierarchy.length,
        },
      ],
    }));
  };

  const removeHierarchyLevel = (index) => {
    setForm((prev) => ({
      ...prev,
      hierarchy: prev.hierarchy
        .filter((_, i) => i !== index)
        .map((item, i) => ({
          ...item,
          sortOrder: i,
        })),
    }));
  };

  const moveHierarchy = (index, direction) => {
    setForm((prev) => {
      const updated = [...prev.hierarchy];

      const targetIndex = index + direction;

      if (targetIndex < 0 || targetIndex >= updated.length) {
        return prev;
      }

      [updated[index], updated[targetIndex]] = [
        updated[targetIndex],
        updated[index],
      ];

      return {
        ...prev,
        hierarchy: updated.map((item, i) => ({
          ...item,
          sortOrder: i,
        })),
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name.trim()) {
      alert("Please enter category name.");
      return;
    }

    if (form.hierarchy.length === 0) {
      alert("Please add at least one hierarchy level.");
      return;
    }

    const hierarchy = form.hierarchy.map((item, index) => ({
      key:
        item.displayType === "ATTRIBUTE"
          ? generateAttributeKey(item.label) || `attribute_${index}`
          : item.displayType.toLowerCase(),

      label: item.label.trim(),

      displayType: item.displayType,

      sortOrder: index,
    }));

    if (hierarchy.some((item) => !item.label)) {
      alert("Please enter a label for every hierarchy level.");
      return;
    }

    const attributeKeys = hierarchy
      .filter((item) => item.displayType === "ATTRIBUTE")
      .map((item) => item.key);

    if (new Set(attributeKeys).size !== attributeKeys.length) {
      alert("Attribute labels must have unique keys.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch("/api/inventory/categories", {
        method: editingId ? "PUT" : "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          ...form,
          _id: editingId,
          parentCategory: form.parentCategory || null,
          hierarchy,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            (editingId
              ? "Unable to update category."
              : "Unable to create category.")
        );
      }

      alert(
        editingId
          ? "Category updated successfully!"
          : "Category created successfully!"
      );

      setShowModal(false);

      resetForm();

      await fetchCategories();
    } catch (error) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  // ======================================
  // CATEGORY TREE
  // ======================================

  const mainCategories = useMemo(
    () =>
      categories
        .filter((category) => !getParentId(category))
        .sort((a, b) => {
          const orderDifference =
            Number(a.sortOrder || 0) - Number(b.sortOrder || 0);

          return orderDifference || a.name.localeCompare(b.name);
        }),
    [categories]
  );

  const getChildren = (parentId) =>
    categories
      .filter(
        (category) => getParentId(category) === String(parentId)
      )
      .sort((a, b) => {
        const orderDifference =
          Number(a.sortOrder || 0) - Number(b.sortOrder || 0);

        return orderDifference || a.name.localeCompare(b.name);
      });

  const totalSubcategories = categories.filter(
    (category) => Boolean(getParentId(category))
  ).length;

  const filteredMainCategories = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return mainCategories;

    return mainCategories.filter((parent) => {
      const children = getChildren(parent._id);

      return (
        parent.name.toLowerCase().includes(query) ||
        children.some((child) =>
          child.name.toLowerCase().includes(query)
        )
      );
    });
  }, [categories, mainCategories, search]);

  const getHierarchyTypeClass = (type) => {
    return String(type || "attribute").toLowerCase();
  };

  const renderHierarchy = (category) => {
    const hierarchy = [...(category.hierarchy || [])].sort(
      (a, b) => a.sortOrder - b.sortOrder
    );

    if (!hierarchy.length) {
      return <span className="hierarchy-not-configured">Not configured</span>;
    }

    return (
      <div className="category-hierarchy-flow">
        {hierarchy.map((level, index) => (
          <div className="category-hierarchy-item" key={`${level.key}-${index}`}>
            {index > 0 && (
              <FaChevronRight className="category-hierarchy-arrow" />
            )}

            <span
              className={`category-hierarchy-badge ${getHierarchyTypeClass(
                level.displayType
              )}`}
            >
              <small>{level.displayType}</small>
              {level.label}
            </span>
          </div>
        ))}
      </div>
    );
  };

  const renderCategoryRow = (category, isChild = false) => {
    const parent = isChild
      ? categories.find(
          (item) => String(item._id) === getParentId(category)
        )
      : null;

    const children = isChild ? [] : getChildren(category._id);

    return (
      <tr
        key={category._id}
        className={isChild ? "category-child-row" : "category-parent-row"}
      >
        <td>
          <div className={`category-name-cell ${isChild ? "is-child" : ""}`}>
            {isChild && <span className="category-tree-connector" />}

            <div className={`category-image-placeholder ${isChild ? "child-icon" : ""}`}>
              {isChild ? <FaFolder /> : <FaFolderOpen />}
            </div>

            <div>
              <div className="category-name-line">
                <strong>{category.name}</strong>

                <span
                  className={`category-type-badge ${
                    isChild ? "child-type" : "parent-type"
                  }`}
                >
                  {isChild ? "CHILD" : "PARENT"}
                </span>
              </div>

              <small>{category.slug}</small>
            </div>
          </div>
        </td>

        <td>
          {parent ? (
            <span className="category-parent-label">
              <FaSitemap />
              {parent.name}
            </span>
          ) : (
            <span className="category-main-label">
              <FaLayerGroup />
              Main Category
            </span>
          )}
        </td>

        <td>
          {renderHierarchy(category)}
        </td>

        <td>
          {!isChild ? (
            <span className="category-child-count">
              <FaBoxes />
              {children.length} Subcategories
            </span>
          ) : (
            <span className="category-child-indicator">
              <FaChevronRight />
              Subcategory
            </span>
          )}
        </td>

        <td>
          <span
            className={`category-status ${
              category.status === "ACTIVE" ? "active" : "inactive"
            }`}
          >
            {category.status}
          </span>
        </td>

        <td>
          {category.createdAt
            ? new Date(category.createdAt).toLocaleDateString()
            : "—"}
        </td>

        <td>
          <button
            type="button"
            onClick={() => openEditModal(category)}
            className="category-edit-button"
            title="Edit category"
          >
            <FaEdit />
            Edit
          </button>
        </td>
      </tr>
    );
  };

  // ======================================
  // PARENT CATEGORY OPTIONS
  // ======================================

  const parentCategories = categories.filter(
    (category) =>
      !getParentId(category) &&
      String(category._id) !== String(editingId)
  );

  return (
    <div className="categories-page">
      <div className="categories-heading">
        <div>
          <span className="categories-eyebrow">
            INVENTORY CONFIGURATION
          </span>

          <h1>Categories</h1>

          <p>
            Organize and configure your inventory product categories.
          </p>
        </div>

        <button className="category-add-btn" onClick={openAddModal}>
          <FaPlus />
          Add Category
        </button>
      </div>

      {/* SUMMARY CARDS */}

      <div className="category-summary-grid">
        <div className="category-summary">
          <div className="category-summary-icon">
            <FaLayerGroup />
          </div>

          <div>
            <span>Total Categories</span>
            <h2>{categories.length}</h2>
          </div>
        </div>

        <div className="category-summary">
          <div className="category-summary-icon parent-summary-icon">
            <FaFolderOpen />
          </div>

          <div>
            <span>Main Categories</span>
            <h2>{mainCategories.length}</h2>
          </div>
        </div>

        <div className="category-summary">
          <div className="category-summary-icon child-summary-icon">
            <FaFolder />
          </div>

          <div>
            <span>Total Subcategories</span>
            <h2>{totalSubcategories}</h2>
          </div>
        </div>
      </div>

      {/* CATEGORY TREE GUIDE */}

      <div className="category-structure-guide">
        <div className="category-guide-icon">
          <FaSitemap />
        </div>

        <div>
          <strong>Category Structure</strong>
          <p>
            Main categories contain subcategories. Products can be assigned
            directly to a main category or to one of its subcategories.
          </p>
        </div>
      </div>

      {/* SEARCH */}

      <div className="category-toolbar">
        <div className="category-search">
          <FaSearch />

          <input
            type="text"
            placeholder="Search parent categories or subcategories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* CATEGORY TABLE */}

      <div className="category-table-wrapper">
        <table className="category-table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Parent Category</th>
              <th>Product Hierarchy</th>
              <th>Subcategories</th>
              <th>Status</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" className="category-empty">
                  Loading categories...
                </td>
              </tr>
            ) : filteredMainCategories.length === 0 ? (
              <tr>
                <td colSpan="7" className="category-empty">
                  No categories found.
                </td>
              </tr>
            ) : (
              filteredMainCategories.map((parent) => {
                const children = getChildren(parent._id);

                const query = search.trim().toLowerCase();

                const matchingChildren = query
                  ? children.filter((child) =>
                      child.name.toLowerCase().includes(query)
                    )
                  : children;

                return (
                  <>
                    {renderCategoryRow(parent, false)}

                    {matchingChildren.map((child) =>
                      renderCategoryRow(child, true)
                    )}
                  </>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="category-table-footer">
        <div>
          Showing <strong>{categories.length}</strong> categories
        </div>

        <div className="category-footer-legend">
          <span className="legend-parent">
            <FaFolderOpen /> Parent
          </span>

          <span className="legend-child">
            <FaFolder /> Child
          </span>
        </div>
      </div>

      {/* ADD / EDIT MODAL */}

      {showModal && (
        <div className="category-modal-overlay">
          <div className="category-modal">
            <div className="category-modal-header">
              <div>
                <span>
                  {editingId
                    ? "UPDATE INVENTORY CATEGORY"
                    : "NEW INVENTORY CATEGORY"}
                </span>

                <h2>
                  {editingId ? "Edit Category" : "Create Category"}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
                className="category-close-btn"
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="category-form-body">
                <div className="category-form-group">
                  <label>Category Name *</label>

                  <input
                    type="text"
                    placeholder="e.g. Swimming Pool Ladders"
                    value={form.name}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        name: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="category-form-group">
                  <label>Parent Category</label>

                  <select
                    value={form.parentCategory}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        parentCategory: e.target.value,
                      })
                    }
                  >
                    <option value="">None — Main Category</option>

                    {parentCategories.map((category) => (
                      <option
                        key={category._id}
                        value={category._id}
                      >
                        {category.name}
                      </option>
                    ))}
                  </select>

                  <small>
                    Choose a parent category to create a subcategory.
                    Leave it empty to create a main category.
                  </small>
                </div>

                <div className="category-form-group">
                  <label>Description</label>

                  <textarea
                    rows="3"
                    placeholder="Enter category description..."
                    value={form.description}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        description: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="category-form-row">
                  <div className="category-form-group">
                    <label>Sort Order</label>

                    <input
                      type="number"
                      min="0"
                      value={form.sortOrder}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          sortOrder: Number(e.target.value),
                        })
                      }
                    />
                  </div>

                  <div className="category-form-group">
                    <label>Status</label>

                    <select
                      value={form.status}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          status: e.target.value,
                        })
                      }
                    >
                      <option value="ACTIVE">Active</option>
                      <option value="INACTIVE">Inactive</option>
                    </select>
                  </div>
                </div>

                {/* HIERARCHY EDITOR */}

                <div className="category-hierarchy-section">
                  <div className="category-hierarchy-heading">
                    <div>
                      <h3>Product Hierarchy</h3>
                      <p>
                        Define how products will be grouped in this category.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={addHierarchyLevel}
                      className="category-add-level"
                    >
                      <FaPlus />
                      Add Level
                    </button>
                  </div>

                  {form.hierarchy.map((level, index) => (
                    <div className="hierarchy-row" key={index}>
                      <span className="hierarchy-number">
                        {index + 1}
                      </span>

                      <input
                        type="text"
                        placeholder="Level name"
                        value={level.label}
                        onChange={(e) =>
                          updateHierarchy(index, "label", e.target.value)
                        }
                      />

                      <select
                        value={level.displayType}
                        onChange={(e) =>
                          updateHierarchy(
                            index,
                            "displayType",
                            e.target.value
                          )
                        }
                      >
                        <option value="ATTRIBUTE">Attribute</option>
                        <option value="BRAND">Brand</option>
                        <option value="SERIES">Series</option>
                        <option value="PRODUCT">Product</option>
                      </select>

                      <div className="hierarchy-actions">
                        <button
                          type="button"
                          onClick={() => moveHierarchy(index, -1)}
                          disabled={index === 0}
                          title="Move up"
                        >
                          <FaArrowUp />
                        </button>

                        <button
                          type="button"
                          onClick={() => moveHierarchy(index, 1)}
                          disabled={index === form.hierarchy.length - 1}
                          title="Move down"
                        >
                          <FaArrowDown />
                        </button>

                        <button
                          type="button"
                          onClick={() => removeHierarchyLevel(index)}
                          className="hierarchy-delete"
                          title="Remove level"
                        >
                          <FaTrash />
                        </button>
                      </div>
                    </div>
                  ))}

                  <div className="hierarchy-note">
                    Example: Horsepower → Brand → Series → Product
                  </div>
                </div>
              </div>

              <div className="category-modal-footer">
                <button
                  type="button"
                  className="category-cancel-btn"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="category-save-btn"
                  disabled={saving}
                >
                  <FaSave />

                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Category"
                      : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}