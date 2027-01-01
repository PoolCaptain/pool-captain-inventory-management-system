"use client";

import { useState } from "react";

import {
  FaPlus,
  FaSearch,
  FaWarehouse,
  FaTimes,
  FaEdit,
  FaMapMarkerAlt,
  FaStar,
  FaCheckCircle,
  FaBan,
} from "react-icons/fa";

import "./warehouses.css";

const initialForm = {
  name: "",
  code: "",
  address: "",
  city: "Karachi",
  description: "",
  isDefault: false,
  status: "active",
};

export default function WarehousesClient({ initialData }) {
  const [warehouses, setWarehouses] = useState(
    initialData?.warehouses || []
  );

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState(initialForm);
  const [message, setMessage] = useState("");

  async function loadWarehouses() {
    try {
      setLoading(true);

      const response = await fetch("/api/inventory/warehouses");
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load warehouses."
        );
      }

      setWarehouses(data.warehouses || []);
    } catch (error) {
      console.error(error);
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  function openAddModal() {
    setEditingId(null);
    setForm({ ...initialForm });
    setMessage("");
    setModalOpen(true);
  }

  function openEditModal(warehouse) {
    setEditingId(warehouse._id);

    setForm({
      name: warehouse.name || "",
      code: warehouse.code || "",
      address: warehouse.address || "",
      city: warehouse.city || "Karachi",
      description: warehouse.description || "",
      isDefault: Boolean(warehouse.isDefault),
      status: warehouse.status || "active",
    });

    setMessage("");
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditingId(null);
    setForm({ ...initialForm });
    setMessage("");
  }

  function handleChange(event) {
    const { name, value, type, checked } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setSaving(true);
    setMessage("");

    try {
      const payload = {
        ...form,
        ...(editingId ? { id: editingId } : {}),
      };

      const response = await fetch("/api/inventory/warehouses", {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to save warehouse."
        );
      }

      closeModal();

      await loadWarehouses();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  const filteredWarehouses = warehouses.filter((warehouse) => {
    const searchText = search.toLowerCase();

    return (
      warehouse.name?.toLowerCase().includes(searchText) ||
      warehouse.code?.toLowerCase().includes(searchText) ||
      warehouse.city?.toLowerCase().includes(searchText) ||
      warehouse.address?.toLowerCase().includes(searchText)
    );
  });

  const activeCount = warehouses.filter(
    (warehouse) => warehouse.status === "active"
  ).length;

  const inactiveCount = warehouses.filter(
    (warehouse) => warehouse.status === "inactive"
  ).length;

  const defaultWarehouse = warehouses.find(
    (warehouse) => warehouse.isDefault
  );

  return (
    <div className="warehouses-page">
      <div className="warehouses-heading">
        <div>
          <div className="warehouses-breadcrumb">
            Inventory <span>/</span> Warehouses
          </div>

          <h1>Warehouse Management</h1>

          <p>
            Manage your storage locations and inventory warehouses.
          </p>
        </div>

        <button
          className="warehouse-add-btn"
          onClick={openAddModal}
        >
          <FaPlus />
          Add Warehouse
        </button>
      </div>

      {message && !modalOpen && (
        <div className="warehouse-alert">{message}</div>
      )}

      <div className="warehouse-stats">
        <div className="warehouse-stat-card">
          <div className="warehouse-stat-icon">
            <FaWarehouse />
          </div>

          <div>
            <span>Total Warehouses</span>
            <strong>{warehouses.length}</strong>
          </div>
        </div>

        <div className="warehouse-stat-card">
          <div className="warehouse-stat-icon green">
            <FaCheckCircle />
          </div>

          <div>
            <span>Active Warehouses</span>
            <strong>{activeCount}</strong>
          </div>
        </div>

        <div className="warehouse-stat-card">
          <div className="warehouse-stat-icon orange">
            <FaBan />
          </div>

          <div>
            <span>Inactive Warehouses</span>
            <strong>{inactiveCount}</strong>
          </div>
        </div>

        <div className="warehouse-stat-card">
          <div className="warehouse-stat-icon purple">
            <FaStar />
          </div>

          <div>
            <span>Default Warehouse</span>
            <strong className="default-stat-name">
              {defaultWarehouse?.name || "Not Set"}
            </strong>
          </div>
        </div>
      </div>

      <div className="warehouse-table-card">
        <div className="warehouse-table-heading">
          <div>
            <h2>All Warehouses</h2>
            <p>View and manage your storage locations.</p>
          </div>

          <div className="warehouse-search">
            <FaSearch />

            <input
              type="text"
              placeholder="Search warehouse..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="warehouse-empty">
            Loading warehouses...
          </div>
        ) : filteredWarehouses.length === 0 ? (
          <div className="warehouse-empty">
            <FaWarehouse />
            <h3>No warehouses found</h3>
            <p>
              Create your first warehouse to start managing stock.
            </p>
          </div>
        ) : (
          <div className="warehouse-table-wrapper">
            <table className="warehouse-table">
              <thead>
                <tr>
                  <th>Warehouse</th>
                  <th>Code</th>
                  <th>Location</th>
                  <th>Default</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredWarehouses.map((warehouse) => (
                  <tr key={warehouse._id}>
                    <td>
                      <div className="warehouse-name-cell">
                        <div className="warehouse-row-icon">
                          <FaWarehouse />
                        </div>

                        <div>
                          <strong>{warehouse.name}</strong>
                          <small>
                            {warehouse.description || "No description"}
                          </small>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className="warehouse-code">
                        {warehouse.code}
                      </span>
                    </td>

                    <td>
                      <div className="warehouse-location">
                        <FaMapMarkerAlt />

                        <div>
                          <strong>{warehouse.city}</strong>
                          <small>
                            {warehouse.address || "Address not provided"}
                          </small>
                        </div>
                      </div>
                    </td>

                    <td>
                      {warehouse.isDefault ? (
                        <span className="warehouse-default-badge">
                          <FaStar /> Default
                        </span>
                      ) : (
                        <span className="warehouse-not-default">
                          —
                        </span>
                      )}
                    </td>

                    <td>
                      <span
                        className={`warehouse-status ${
                          warehouse.status === "active"
                            ? "active"
                            : "inactive"
                        }`}
                      >
                        {warehouse.status}
                      </span>
                    </td>

                    <td>
                      <button
                        className="warehouse-edit-btn"
                        onClick={() => openEditModal(warehouse)}
                        title="Edit warehouse"
                      >
                        <FaEdit />
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div
          className="warehouse-modal-overlay"
          onClick={closeModal}
        >
          <div
            className="warehouse-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="warehouse-modal-header">
              <div>
                <h2>
                  {editingId
                    ? "Edit Warehouse"
                    : "Add New Warehouse"}
                </h2>

                <p>
                  Enter the warehouse information below.
                </p>
              </div>

              <button
                className="warehouse-modal-close"
                onClick={closeModal}
                type="button"
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="warehouse-form-grid">
                <div className="warehouse-form-group">
                  <label>
                    Warehouse Name <span>*</span>
                  </label>

                  <input
                    type="text"
                    name="name"
                    placeholder="Pool Captain Main Warehouse"
                    value={form.name}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="warehouse-form-group">
                  <label>
                    Warehouse Code <span>*</span>
                  </label>

                  <input
                    type="text"
                    name="code"
                    placeholder="PC-MAIN"
                    value={form.code}
                    onChange={handleChange}
                    required
                  />

                  <small>Unique identification code.</small>
                </div>

                <div className="warehouse-form-group">
                  <label>City</label>

                  <input
                    type="text"
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                  />
                </div>

                <div className="warehouse-form-group">
                  <label>Address</label>

                  <input
                    type="text"
                    name="address"
                    placeholder="Enter warehouse address"
                    value={form.address}
                    onChange={handleChange}
                  />
                </div>

                <div className="warehouse-form-group full">
                  <label>Description</label>

                  <textarea
                    name="description"
                    placeholder="Additional warehouse information..."
                    value={form.description}
                    onChange={handleChange}
                    rows="3"
                  />
                </div>

                <div className="warehouse-form-group">
                  <label>Status</label>

                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <label className="warehouse-default-checkbox">
                <input
                  type="checkbox"
                  name="isDefault"
                  checked={form.isDefault}
                  onChange={handleChange}
                />

                <span>
                  <strong>Set as default warehouse</strong>
                  <small>
                    This warehouse will be selected by default in stock
                    transactions.
                  </small>
                </span>
              </label>

              {message && (
                <div className="warehouse-form-error">
                  {message}
                </div>
              )}

              <div className="warehouse-modal-actions">
                <button
                  type="button"
                  className="warehouse-cancel-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="warehouse-save-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Warehouse"
                    : "Save Warehouse"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}