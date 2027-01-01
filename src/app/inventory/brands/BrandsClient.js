"use client";

import { useMemo, useState } from "react";

import {
  FaPlus,
  FaSearch,
  FaTimes,
  FaTag,
  FaImage,
  FaLayerGroup,
} from "react-icons/fa";

import "./brands.css";

const initialForm = {
  name: "",
  slug: "",
  description: "",
  imageUrl: "",
  status: "ACTIVE",
};

function createSlug(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function BrandsClient({ initialData }) {
  const [brands, setBrands] = useState(
    initialData?.brands || []
  );

  const [form, setForm] = useState(initialForm);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // --------------------------------------------------
  // REFRESH BRANDS AFTER CHANGES
  // --------------------------------------------------

  async function loadBrands() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/inventory/brands", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load brands."
        );
      }

      setBrands(data.brands || []);
    } catch (err) {
      setError(err.message || "Unable to load brands.");
    } finally {
      setLoading(false);
    }
  }

  // --------------------------------------------------
  // MODAL
  // --------------------------------------------------

  function openModal() {
    setForm(initialForm);
    setError("");
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;

    setModalOpen(false);
    setForm(initialForm);
    setError("");
  }

  // --------------------------------------------------
  // FORM
  // --------------------------------------------------

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((previous) => {
      const updated = {
        ...previous,
        [name]: value,
      };

      if (name === "name") {
        updated.slug = createSlug(value);
      }

      return updated;
    });
  }

  // --------------------------------------------------
  // CREATE BRAND
  // --------------------------------------------------

  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError("Please enter a brand name.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch("/api/inventory/brands", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: form.name.trim(),
          slug: form.slug.trim(),
          description: form.description.trim(),
          image: {
            url: form.imageUrl.trim(),
            key: "",
          },
          status: form.status,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to create brand."
        );
      }

      setSuccess("Brand created successfully.");

      setModalOpen(false);
      setForm(initialForm);

      await loadBrands();
    } catch (err) {
      setError(err.message || "Unable to save brand.");
    } finally {
      setSaving(false);
    }
  }

  // --------------------------------------------------
  // FILTER BRANDS
  // --------------------------------------------------

  const filteredBrands = useMemo(() => {
    return brands.filter((brand) => {
      const searchValue = search.toLowerCase();

      const matchesSearch =
        brand.name?.toLowerCase().includes(searchValue) ||
        brand.slug?.toLowerCase().includes(searchValue);

      const matchesStatus =
        !statusFilter || brand.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [brands, search, statusFilter]);

  // --------------------------------------------------
  // STATISTICS
  // --------------------------------------------------

  const activeCount = brands.filter(
    (brand) => brand.status === "ACTIVE"
  ).length;

  const inactiveCount = brands.filter(
    (brand) => brand.status === "INACTIVE"
  ).length;

  // --------------------------------------------------
  // PAGE
  // --------------------------------------------------

  return (
    <div className="brands-page">

      {/* PAGE HEADER */}

      <div className="brands-heading">
        <div>
          <div className="brands-breadcrumb">
            Inventory <span>/</span> Management <span>/</span> Brands
          </div>

          <h1>Brand Management</h1>

          <p>
            Manage manufacturers and brands used in your inventory.
          </p>
        </div>

        <button
          className="brands-add-button"
          onClick={openModal}
        >
          <FaPlus />
          Add Brand
        </button>
      </div>

      {/* MESSAGES */}

      {success && (
        <div className="brands-success">
          {success}
        </div>
      )}

      {error && !modalOpen && (
        <div className="brands-error">
          {error}
        </div>
      )}

      {/* STATISTICS */}

      <div className="brands-stats">

        <div className="brands-stat-card">
          <div className="brands-stat-icon">
            <FaTag />
          </div>

          <div>
            <span>Total Brands</span>
            <strong>{brands.length}</strong>
          </div>
        </div>

        <div className="brands-stat-card">
          <div className="brands-stat-icon active-icon">
            <FaLayerGroup />
          </div>

          <div>
            <span>Active Brands</span>
            <strong>{activeCount}</strong>
          </div>
        </div>

        <div className="brands-stat-card">
          <div className="brands-stat-icon inactive-icon">
            <FaTag />
          </div>

          <div>
            <span>Inactive Brands</span>
            <strong>{inactiveCount}</strong>
          </div>
        </div>

      </div>

      {/* BRANDS TABLE */}

      <div className="brands-table-card">

        <div className="brands-toolbar">

          <div className="brands-search">
            <FaSearch />

            <input
              type="text"
              placeholder="Search brand name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>

        </div>

        <div className="brands-table-wrapper">

          <table className="brands-table">

            <thead>
              <tr>
                <th>Brand</th>
                <th>Slug</th>
                <th>Description</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan="4" className="brands-empty">
                    Loading brands...
                  </td>
                </tr>
              ) : filteredBrands.length === 0 ? (
                <tr>
                  <td colSpan="4" className="brands-empty">
                    <FaTag />

                    <strong>No brands found</strong>

                    <span>
                      Click Add Brand to register your first brand.
                    </span>
                  </td>
                </tr>
              ) : (
                filteredBrands.map((brand) => (
                  <tr key={brand._id}>

                    <td>
                      <div className="brands-name-cell">

                        <div className="brands-logo">
                          {brand.image?.url ? (
                            <img
                              src={brand.image.url}
                              alt={brand.name}
                            />
                          ) : (
                            <FaTag />
                          )}
                        </div>

                        <strong>{brand.name}</strong>

                      </div>
                    </td>

                    <td>
                      <span className="brands-slug">
                        {brand.slug}
                      </span>
                    </td>

                    <td>
                      <span className="brands-description">
                        {brand.description || "—"}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`brands-status ${
                          brand.status === "ACTIVE"
                            ? "active"
                            : "inactive"
                        }`}
                      >
                        {brand.status || "ACTIVE"}
                      </span>
                    </td>

                  </tr>
                ))
              )}

            </tbody>

          </table>

        </div>

        <div className="brands-table-footer">
          Showing {filteredBrands.length} of {brands.length} brands
        </div>

      </div>

      {/* ADD BRAND MODAL */}

      {modalOpen && (
        <div
          className="brands-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              closeModal();
            }
          }}
        >

          <div className="brands-modal">

            <div className="brands-modal-header">

              <div>
                <h2>Add New Brand</h2>

                <p>
                  Enter manufacturer or brand information.
                </p>
              </div>

              <button
                type="button"
                className="brands-close-button"
                onClick={closeModal}
              >
                <FaTimes />
              </button>

            </div>

            <form onSubmit={handleSubmit}>

              <div className="brands-form-group">
                <label>
                  Brand Name <span>*</span>
                </label>

                <input
                  type="text"
                  name="name"
                  placeholder="e.g. Minder"
                  value={form.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="brands-form-group">
                <label>Slug</label>

                <input
                  type="text"
                  name="slug"
                  value={form.slug}
                  onChange={handleChange}
                  placeholder="minder"
                />

                <small>
                  Automatically generated from brand name.
                </small>
              </div>

              <div className="brands-form-group">
                <label>Description</label>

                <textarea
                  name="description"
                  rows="3"
                  placeholder="Enter brand description..."
                  value={form.description}
                  onChange={handleChange}
                />
              </div>

              <div className="brands-form-group">
                <label>
                  Brand Logo URL
                </label>

                <div className="brands-image-input">
                  <FaImage />

                  <input
                    type="url"
                    name="imageUrl"
                    placeholder="https://example.com/brand-logo.png"
                    value={form.imageUrl}
                    onChange={handleChange}
                  />
                </div>

                <small>
                  You can add a hosted logo URL now. Direct image upload
                  will be connected to your S3 storage in a later step.
                </small>

                {form.imageUrl && (
                  <div className="brands-image-preview">
                    <img
                      src={form.imageUrl}
                      alt="Brand logo preview"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  </div>
                )}
              </div>

              <div className="brands-form-group">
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
                <div className="brands-error">
                  {error}
                </div>
              )}

              <div className="brands-modal-actions">

                <button
                  type="button"
                  className="brands-cancel-button"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="brands-save-button"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Brand"}
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

    </div>
  );
}