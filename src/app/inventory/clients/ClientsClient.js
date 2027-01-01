"use client";

import { useMemo, useState } from "react";

import {
  FaPlus,
  FaSearch,
  FaUsers,
  FaBuilding,
  FaUser,
  FaPhone,
  FaEnvelope,
  FaEdit,
  FaTrash,
  FaTimes,
  FaSave,
  FaMapMarkerAlt,
  FaFilter,
  FaCheckCircle,
  FaUserSlash,
} from "react-icons/fa";

import "./clients.css";

const emptyForm = {
  clientType: "COMPANY",
  name: "",
  contactPerson: "",
  phone: "",
  whatsapp: "",
  email: "",
  website: "",
  taxNumber: "",
  billingAddress: "",
  city: "Karachi",
  country: "Pakistan",
  notes: "",
  status: "ACTIVE",
};

export default function ClientsClient({ initialData }) {
  const [clients, setClients] = useState(
    initialData?.clients || []
  );

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Refresh clients after create, update or delete.
  const fetchClients = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/inventory/clients", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load clients.");
      }

      setClients(data.clients || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Statistics
  const statistics = useMemo(() => {
    return {
      total: clients.length,

      companies: clients.filter(
        (client) => client.clientType === "COMPANY"
      ).length,

      individuals: clients.filter(
        (client) => client.clientType === "INDIVIDUAL"
      ).length,

      active: clients.filter(
        (client) => client.status === "ACTIVE"
      ).length,

      inactive: clients.filter(
        (client) => client.status === "INACTIVE"
      ).length,
    };
  }, [clients]);

  // Search and filtering
  const filteredClients = useMemo(() => {
    return clients.filter((client) => {
      const searchText = search.toLowerCase().trim();

      const matchesSearch =
        !searchText ||
        [
          client.name,
          client.clientCode,
          client.contactPerson,
          client.phone,
          client.whatsapp,
          client.email,
          client.city,
        ].some((value) =>
          String(value || "").toLowerCase().includes(searchText)
        );

      const matchesType =
        typeFilter === "ALL" ||
        client.clientType === typeFilter;

      const matchesStatus =
        statusFilter === "ALL" ||
        client.status === statusFilter;

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [clients, search, typeFilter, statusFilter]);

  // Form handling
  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const openAddModal = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
    setSuccess("");
    setShowModal(true);
  };

  const openEditModal = (client) => {
    setEditingId(client._id);

    setForm({
      clientType: client.clientType || "COMPANY",
      name: client.name || "",
      contactPerson: client.contactPerson || "",
      phone: client.phone || "",
      whatsapp: client.whatsapp || "",
      email: client.email || "",
      website: client.website || "",
      taxNumber: client.taxNumber || "",
      billingAddress: client.billingAddress || "",
      city: client.city || "Karachi",
      country: client.country || "Pakistan",
      notes: client.notes || "",
      status: client.status || "ACTIVE",
    });

    setError("");
    setSuccess("");
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingId(null);
    setForm({ ...emptyForm });
  };

  // Save client
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.name.trim()) {
      setError("Please enter the client or company name.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const url = editingId
        ? `/api/inventory/clients/${editingId}`
        : "/api/inventory/clients";

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save client.");
      }

      setSuccess(
        editingId
          ? "Client updated successfully."
          : "Client added successfully."
      );

      setShowModal(false);
      setEditingId(null);
      setForm({ ...emptyForm });

      await fetchClients();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Delete client
  const handleDelete = async (client) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${client.name}"?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      const response = await fetch(
        `/api/inventory/clients/${client._id}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete client.");
      }

      setSuccess("Client deleted successfully.");

      await fetchClients();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="clients-page">

      {/* Page Heading */}
      <div className="clients-page-heading">
        <div>
          <span className="clients-eyebrow">
            CONTACT MANAGEMENT
          </span>

          <h1>Clients</h1>

          <p>
            Manage your customers, companies and contact information.
          </p>
        </div>

        <button
          className="clients-add-button"
          onClick={openAddModal}
        >
          <FaPlus />
          Add New Client
        </button>
      </div>

      {/* Notifications */}
      {error && !showModal && (
        <div className="clients-alert clients-alert-error">
          {error}

          <button onClick={() => setError("")}>
            <FaTimes />
          </button>
        </div>
      )}

      {success && (
        <div className="clients-alert clients-alert-success">
          <FaCheckCircle />
          {success}

          <button onClick={() => setSuccess("")}>
            <FaTimes />
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="clients-stats-grid">

        <div className="clients-stat-card">
          <div className="clients-stat-icon blue">
            <FaUsers />
          </div>

          <div>
            <span>Total Clients</span>
            <h2>{statistics.total}</h2>
          </div>
        </div>

        <div className="clients-stat-card">
          <div className="clients-stat-icon purple">
            <FaBuilding />
          </div>

          <div>
            <span>Companies</span>
            <h2>{statistics.companies}</h2>
          </div>
        </div>

        <div className="clients-stat-card">
          <div className="clients-stat-icon orange">
            <FaUser />
          </div>

          <div>
            <span>Individuals</span>
            <h2>{statistics.individuals}</h2>
          </div>
        </div>

        <div className="clients-stat-card">
          <div className="clients-stat-icon green">
            <FaCheckCircle />
          </div>

          <div>
            <span>Active Clients</span>
            <h2>{statistics.active}</h2>
          </div>
        </div>

        <div className="clients-stat-card">
          <div className="clients-stat-icon red">
            <FaUserSlash />
          </div>

          <div>
            <span>Inactive Clients</span>
            <h2>{statistics.inactive}</h2>
          </div>
        </div>

      </div>

      {/* Client Table */}
      <div className="clients-table-container">

        <div className="clients-table-header">
          <div>
            <h2>Client Directory</h2>

            <p>
              {filteredClients.length} client records found
            </p>
          </div>

          <div className="clients-filters">

            <div className="clients-search">
              <FaSearch />

              <input
                type="text"
                placeholder="Search clients..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <div className="clients-filter-select">
              <FaFilter />

              <select
                value={typeFilter}
                onChange={(event) =>
                  setTypeFilter(event.target.value)
                }
              >
                <option value="ALL">All Types</option>
                <option value="COMPANY">Companies</option>
                <option value="INDIVIDUAL">Individuals</option>
              </select>
            </div>

            <select
              className="clients-status-filter"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>

          </div>
        </div>

        <div className="clients-table-scroll">

          <table className="clients-table">

            <thead>
              <tr>
                <th>CLIENT</th>
                <th>CLIENT CODE</th>
                <th>CONTACT DETAILS</th>
                <th>LOCATION</th>
                <th>TYPE</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan="7" className="clients-empty">
                    Loading clients...
                  </td>
                </tr>
              ) : filteredClients.length === 0 ? (
                <tr>
                  <td colSpan="7" className="clients-empty">
                    <FaUsers />

                    <strong>No clients found</strong>

                    <span>
                      Add a new client or change your search filters.
                    </span>
                  </td>
                </tr>
              ) : (
                filteredClients.map((client) => (
                  <tr key={client._id}>

                    <td>
                      <div className="clients-name-cell">

                        <div className="clients-avatar">
                          {client.clientType === "COMPANY"
                            ? <FaBuilding />
                            : <FaUser />}
                        </div>

                        <div>
                          <strong>{client.name}</strong>

                          <small>
                            {client.contactPerson || "No contact person"}
                          </small>
                        </div>

                      </div>
                    </td>

                    <td>
                      <span className="clients-code">
                        {client.clientCode || "—"}
                      </span>
                    </td>

                    <td>
                      <div className="clients-contact-cell">

                        {client.phone && (
                          <span>
                            <FaPhone />
                            {client.phone}
                          </span>
                        )}

                        {client.email && (
                          <span>
                            <FaEnvelope />
                            {client.email}
                          </span>
                        )}

                        {!client.phone && !client.email && "—"}

                      </div>
                    </td>

                    <td>
                      <div className="clients-location">
                        <FaMapMarkerAlt />
                        {client.city || "—"}
                      </div>
                    </td>

                    <td>
                      <span
                        className={`clients-type-badge ${
                          client.clientType === "COMPANY"
                            ? "company"
                            : "individual"
                        }`}
                      >
                        {client.clientType === "COMPANY"
                          ? "Company"
                          : "Individual"}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`clients-status-badge ${
                          client.status === "ACTIVE"
                            ? "active"
                            : "inactive"
                        }`}
                      >
                        {client.status === "ACTIVE"
                          ? "Active"
                          : "Inactive"}
                      </span>
                    </td>

                    <td>
                      <div className="clients-actions">

                        <button
                          className="clients-edit-button"
                          title="Edit Client"
                          onClick={() => openEditModal(client)}
                        >
                          <FaEdit />
                        </button>

                        <button
                          className="clients-delete-button"
                          title="Delete Client"
                          onClick={() => handleDelete(client)}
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

      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div
          className="clients-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >

          <div className="clients-modal">

            <div className="clients-modal-header">
              <div>
                <span>CLIENT MANAGEMENT</span>

                <h2>
                  {editingId
                    ? "Edit Client"
                    : "Register New Client"}
                </h2>
              </div>

              <button
                onClick={closeModal}
                disabled={saving}
                className="clients-modal-close"
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <div className="clients-form-body">

                {error && (
                  <div className="clients-alert clients-alert-error">
                    {error}
                  </div>
                )}

                <div className="clients-form-section">
                  <h3>Basic Information</h3>

                  <div className="clients-form-grid">

                    <div className="clients-form-field">
                      <label>Client Type *</label>

                      <select
                        name="clientType"
                        value={form.clientType}
                        onChange={handleChange}
                      >
                        <option value="COMPANY">Company</option>
                        <option value="INDIVIDUAL">Individual</option>
                      </select>
                    </div>

                    <div className="clients-form-field">
                      <label>Client / Company Name *</label>

                      <input
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        placeholder="Enter client or company name"
                        required
                      />
                    </div>

                    <div className="clients-form-field">
                      <label>Contact Person</label>

                      <input
                        name="contactPerson"
                        value={form.contactPerson}
                        onChange={handleChange}
                        placeholder="Enter contact person"
                      />
                    </div>

                    <div className="clients-form-field">
                      <label>Tax Number / NTN</label>

                      <input
                        name="taxNumber"
                        value={form.taxNumber}
                        onChange={handleChange}
                        placeholder="Enter NTN or tax number"
                      />
                    </div>

                  </div>
                </div>

                <div className="clients-form-section">
                  <h3>Contact Information</h3>

                  <div className="clients-form-grid">

                    <div className="clients-form-field">
                      <label>Phone Number</label>

                      <input
                        name="phone"
                        value={form.phone}
                        onChange={handleChange}
                        placeholder="+92 300 0000000"
                      />
                    </div>

                    <div className="clients-form-field">
                      <label>WhatsApp Number</label>

                      <input
                        name="whatsapp"
                        value={form.whatsapp}
                        onChange={handleChange}
                        placeholder="+92 300 0000000"
                      />
                    </div>

                    <div className="clients-form-field">
                      <label>Email Address</label>

                      <input
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        placeholder="email@example.com"
                      />
                    </div>

                    <div className="clients-form-field">
                      <label>Website</label>

                      <input
                        name="website"
                        value={form.website}
                        onChange={handleChange}
                        placeholder="www.example.com"
                      />
                    </div>

                  </div>
                </div>

                <div className="clients-form-section">
                  <h3>Address Information</h3>

                  <div className="clients-form-grid">

                    <div className="clients-form-field full">
                      <label>Billing Address</label>

                      <textarea
                        name="billingAddress"
                        value={form.billingAddress}
                        onChange={handleChange}
                        placeholder="Enter complete billing address"
                        rows="3"
                      />
                    </div>

                    <div className="clients-form-field">
                      <label>City</label>

                      <input
                        name="city"
                        value={form.city}
                        onChange={handleChange}
                        placeholder="Karachi"
                      />
                    </div>

                    <div className="clients-form-field">
                      <label>Country</label>

                      <input
                        name="country"
                        value={form.country}
                        onChange={handleChange}
                        placeholder="Pakistan"
                      />
                    </div>

                  </div>
                </div>

                <div className="clients-form-section">
                  <h3>Additional Information</h3>

                  <div className="clients-form-grid">

                    <div className="clients-form-field">
                      <label>Client Status</label>

                      <select
                        name="status"
                        value={form.status}
                        onChange={handleChange}
                      >
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                      </select>
                    </div>

                    <div className="clients-form-field full">
                      <label>Notes</label>

                      <textarea
                        name="notes"
                        value={form.notes}
                        onChange={handleChange}
                        placeholder="Additional client information..."
                        rows="3"
                      />
                    </div>

                  </div>
                </div>

              </div>

              <div className="clients-modal-footer">

                <button
                  type="button"
                  className="clients-cancel-button"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="clients-save-button"
                  disabled={saving}
                >
                  {saving ? (
                    "Saving..."
                  ) : (
                    <>
                      <FaSave />

                      {editingId
                        ? "Update Client"
                        : "Save Client"}
                    </>
                  )}
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

    </div>
  );
}