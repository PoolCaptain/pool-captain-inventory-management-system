"use client";

import { useMemo, useState } from "react";

import {
  FaPlus,
  FaSearch,
  FaTimes,
  FaLayerGroup,
} from "react-icons/fa";

import "./series.css";

const initialForm = {
  name: "",
  category: "",
  brand: "",
  description: "",
  status: "ACTIVE",
};

export default function SeriesClient({ initialData }) {
  const [series, setSeries] = useState(
    initialData?.series || []
  );

  const [categories, setCategories] = useState(
    initialData?.categories || []
  );

  const [brands, setBrands] = useState(
    initialData?.brands || []
  );

  const [form, setForm] = useState(initialForm);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [brandFilter, setBrandFilter] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [seriesRes, categoryRes, brandRes] = await Promise.all([
        fetch("/api/inventory/series"),
        fetch("/api/inventory/categories"),
        fetch("/api/inventory/brands"),
      ]);

      const seriesData = await seriesRes.json();
      const categoryData = await categoryRes.json();
      const brandData = await brandRes.json();

      if (!seriesRes.ok || !seriesData.success) {
        throw new Error(
          seriesData.message || "Unable to load series."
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

      setSeries(seriesData.series || []);
      setCategories(categoryData.categories || []);
      setBrands(brandData.brands || []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function openAddModal() {
    setForm(initialForm);
    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;

    setModalOpen(false);
    setForm(initialForm);
  }

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError("Please enter a series name.");
      return;
    }

    if (!form.category) {
      setError("Please select a category.");
      return;
    }

    if (!form.brand) {
      setError("Please select a brand.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch("/api/inventory/series", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: form.name.trim(),
          category: form.category,
          brand: form.brand,
          description: form.description.trim(),
          status: form.status,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to create series."
        );
      }

      setSuccess("Series created successfully.");

      setForm(initialForm);

      await loadData();

      setModalOpen(false);
    } catch (err) {
      setError(err.message || "Unable to save series.");
    } finally {
      setSaving(false);
    }
  }

  const filteredSeries = useMemo(() => {
    return series.filter((item) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        item.name?.toLowerCase().includes(searchText) ||
        item.slug?.toLowerCase().includes(searchText) ||
        item.brand?.name?.toLowerCase().includes(searchText) ||
        item.category?.name?.toLowerCase().includes(searchText);

      const matchesCategory =
        !categoryFilter ||
        item.category?._id === categoryFilter;

      const matchesBrand =
        !brandFilter ||
        item.brand?._id === brandFilter;

      return matchesSearch && matchesCategory && matchesBrand;
    });
  }, [series, search, categoryFilter, brandFilter]);

  return (
    <div className="series-page">
      <div className="series-page-heading">
        <div>
          <div className="series-breadcrumb">
            Inventory <span>/</span> Management <span>/</span> Series
          </div>

          <h1>Series Management</h1>

          <p>
            Manage product series and connect them with their respective
            categories and brands.
          </p>
        </div>

        <button
          className="series-add-button"
          onClick={openAddModal}
        >
          <FaPlus />
          Add Series
        </button>
      </div>

      {success && (
        <div className="series-success-message">
          {success}
        </div>
      )}

      {error && !modalOpen && (
        <div className="series-error-message">
          {error}
        </div>
      )}

      <div className="series-stats">
        <div className="series-stat-card">
          <div className="series-stat-icon">
            <FaLayerGroup />
          </div>

          <div>
            <span>Total Series</span>
            <strong>{series.length}</strong>
          </div>
        </div>

        <div className="series-stat-card">
          <div className="series-stat-icon">
            <FaLayerGroup />
          </div>

          <div>
            <span>Active Series</span>
            <strong>
              {
                series.filter(
                  (item) => item.status === "ACTIVE"
                ).length
              }
            </strong>
          </div>
        </div>

        <div className="series-stat-card">
          <div className="series-stat-icon">
            <FaLayerGroup />
          </div>

          <div>
            <span>Categories</span>
            <strong>{categories.length}</strong>
          </div>
        </div>

        <div className="series-stat-card">
          <div className="series-stat-icon">
            <FaLayerGroup />
          </div>

          <div>
            <span>Brands</span>
            <strong>{brands.length}</strong>
          </div>
        </div>
      </div>

      <div className="series-table-card">
        <div className="series-toolbar">
          <div className="series-search">
            <FaSearch />

            <input
              type="text"
              placeholder="Search series, brand or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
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

          <select
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
          >
            <option value="">All Brands</option>

            {brands.map((brand) => (
              <option
                key={brand._id}
                value={brand._id}
              >
                {brand.name}
              </option>
            ))}
          </select>
        </div>

        <div className="series-table-wrapper">
          <table className="series-table">
            <thead>
              <tr>
                <th>Series Name</th>
                <th>Category</th>
                <th>Brand</th>
                <th>Slug</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="series-empty">
                    Loading series...
                  </td>
                </tr>
              ) : filteredSeries.length === 0 ? (
                <tr>
                  <td colSpan="5" className="series-empty">
                    <FaLayerGroup />
                    <strong>No series found</strong>
                    <span>
                      Click Add Series to register your first series.
                    </span>
                  </td>
                </tr>
              ) : (
                filteredSeries.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <div className="series-name-cell">
                        <div className="series-row-icon">
                          <FaLayerGroup />
                        </div>

                        <strong>{item.name}</strong>
                      </div>
                    </td>

                    <td>
                      {item.category?.name || "—"}
                    </td>

                    <td>
                      <span className="series-brand-label">
                        {item.brand?.name || "—"}
                      </span>
                    </td>

                    <td>
                      <span className="series-slug">
                        {item.slug || "—"}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`series-status ${
                          item.status === "ACTIVE"
                            ? "active"
                            : "inactive"
                        }`}
                      >
                        {item.status || "ACTIVE"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="series-table-footer">
          Showing {filteredSeries.length} of {series.length} series
        </div>
      </div>

      {modalOpen && (
        <div
          className="series-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="series-modal">
            <div className="series-modal-header">
              <div>
                <h2>Add New Series</h2>
                <p>Register a series under a category and brand.</p>
              </div>

              <button
                type="button"
                className="series-modal-close"
                onClick={closeModal}
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="series-form-group">
                <label>
                  Series Name <span>*</span>
                </label>

                <input
                  type="text"
                  name="name"
                  placeholder="e.g. MXB Series"
                  value={form.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="series-form-row">
                <div className="series-form-group">
                  <label>
                    Category <span>*</span>
                  </label>

                  <select
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select Category</option>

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

                <div className="series-form-group">
                  <label>
                    Brand <span>*</span>
                  </label>

                  <select
                    name="brand"
                    value={form.brand}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select Brand</option>

                    {brands.map((brand) => (
                      <option
                        key={brand._id}
                        value={brand._id}
                      >
                        {brand.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="series-form-group">
                <label>Description</label>

                <textarea
                  name="description"
                  placeholder="Enter series details..."
                  rows="4"
                  value={form.description}
                  onChange={handleChange}
                />
              </div>

              <div className="series-form-group">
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

              {error && (
                <div className="series-error-message">
                  {error}
                </div>
              )}

              <div className="series-modal-actions">
                <button
                  type="button"
                  className="series-cancel-button"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="series-save-button"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Series"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}