"use client";

import { useState } from "react";

import {
  FaPlus,
  FaSearch,
  FaTimes,
  FaEdit,
  FaBuilding,
  FaEnvelope,
  FaMapMarkerAlt,
  FaUsers,
  FaSave,
  FaUserTie,
  FaWhatsapp,
} from "react-icons/fa";

import "./vendors.css";

const initialForm = {
  name: "",
  companyName: "",
  contactPerson: "",
  phone: "",
  whatsapp: "",
  email: "",
  address: "",
  city: "Karachi",
  ntn: "",
  strn: "",
  openingBalance: 0,
  remarks: "",
  status: "active",
};

export default function VendorsClient({ initialData }) {
  const [vendors, setVendors] = useState(initialData.vendors || []);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({ ...initialForm });

  async function fetchVendors() {
    try {
      setLoading(true);

      const response = await fetch("/api/inventory/vendors");
      const data = await response.json();

      if (data.success) {
        setVendors(data.vendors || []);
      } else {
        alert(data.message || "Unable to load vendors.");
      }
    } catch (error) {
      console.error(error);
      alert("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function openAddModal() {
    setEditingId(null);
    setForm({ ...initialForm });
    setModalOpen(true);
  }

  function openEditModal(vendor) {
    setEditingId(vendor._id);

    setForm({
      name: vendor.name || "",
      companyName: vendor.companyName || "",
      contactPerson: vendor.contactPerson || "",
      phone: vendor.phone || "",
      whatsapp: vendor.whatsapp || "",
      email: vendor.email || "",
      address: vendor.address || "",
      city: vendor.city || "Karachi",
      ntn: vendor.ntn || "",
      strn: vendor.strn || "",
      openingBalance: vendor.openingBalance ?? 0,
      remarks: vendor.remarks || "",
      status: vendor.status || "active",
    });

    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (!form.name.trim()) {
      alert("Please enter vendor name.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch("/api/inventory/vendors", {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          editingId ? { ...form, id: editingId } : form
        ),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save vendor.");
      }

      alert(data.message);

      setModalOpen(false);
      setForm({ ...initialForm });
      setEditingId(null);

      await fetchVendors();
    } catch (error) {
      console.error(error);
      alert(error.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(vendor) {
    const newStatus =
      vendor.status === "active" ? "inactive" : "active";

    const confirmed = window.confirm(
      `Are you sure you want to ${
        newStatus === "active" ? "activate" : "deactivate"
      } ${vendor.name}?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch("/api/inventory/vendors", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: vendor._id,
          status: newStatus,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update vendor.");
      }

      await fetchVendors();
    } catch (error) {
      alert(error.message);
    }
  }

  const filteredVendors = vendors.filter((vendor) => {
    const searchText = search.toLowerCase();

    return (
      vendor.name?.toLowerCase().includes(searchText) ||
      vendor.companyName?.toLowerCase().includes(searchText) ||
      vendor.contactPerson?.toLowerCase().includes(searchText) ||
      vendor.phone?.toLowerCase().includes(searchText) ||
      vendor.email?.toLowerCase().includes(searchText)
    );
  });

  const activeVendors = vendors.filter(
    (vendor) => vendor.status === "active"
  ).length;

  const inactiveVendors = vendors.filter(
    (vendor) => vendor.status === "inactive"
  ).length;

  const totalOpeningBalance = vendors.reduce(
    (total, vendor) =>
      total + Number(vendor.openingBalance || 0),
    0
  );

  function formatCurrency(value) {
    return new Intl.NumberFormat("en-PK", {
      style: "currency",
      currency: "PKR",
      maximumFractionDigits: 0,
    }).format(Number(value || 0));
  }

  return (
    <div className="vendors-page">
      <div className="vendors-heading">
        <div>
          <span className="vendors-eyebrow">
            INVENTORY MANAGEMENT
          </span>

          <h1>Vendor Management</h1>

          <p>
            Manage your suppliers, company details and vendor
            information.
          </p>
        </div>

        <button
          className="vendor-primary-btn"
          onClick={openAddModal}
        >
          <FaPlus />
          Add New Vendor
        </button>
      </div>

      <div className="vendor-stats-grid">
        <div className="vendor-stat-card">
          <div className="vendor-stat-icon blue">
            <FaUsers />
          </div>

          <div>
            <span>Total Vendors</span>
            <h2>{vendors.length}</h2>
          </div>
        </div>

        <div className="vendor-stat-card">
          <div className="vendor-stat-icon green">
            <FaBuilding />
          </div>

          <div>
            <span>Active Vendors</span>
            <h2>{activeVendors}</h2>
          </div>
        </div>

        <div className="vendor-stat-card">
          <div className="vendor-stat-icon orange">
            <FaUserTie />
          </div>

          <div>
            <span>Inactive Vendors</span>
            <h2>{inactiveVendors}</h2>
          </div>
        </div>

        <div className="vendor-stat-card">
          <div className="vendor-stat-icon purple">
            <FaEnvelope />
          </div>

          <div>
            <span>Total Opening Balance</span>
            <h2 className="vendor-balance">
              {formatCurrency(totalOpeningBalance)}
            </h2>
          </div>
        </div>
      </div>

      <div className="vendors-table-card">
        <div className="vendors-table-header">
          <div>
            <h2>All Vendors</h2>
            <p>View and manage your registered suppliers.</p>
          </div>

          <div className="vendor-search-box">
            <FaSearch />

            <input
              type="text"
              placeholder="Search vendors..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="vendors-table-wrapper">
          <table className="vendors-table">
            <thead>
              <tr>
                <th>VENDOR</th>
                <th>CONTACT PERSON</th>
                <th>PHONE</th>
                <th>LOCATION</th>
                <th>OPENING BALANCE</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="vendor-empty">
                    Loading vendors...
                  </td>
                </tr>
              ) : filteredVendors.length === 0 ? (
                <tr>
                  <td colSpan="7" className="vendor-empty">
                    <FaBuilding />
                    <strong>No vendors found</strong>
                    <span>
                      Add your first vendor to get started.
                    </span>
                  </td>
                </tr>
              ) : (
                filteredVendors.map((vendor) => (
                  <tr key={vendor._id}>
                    <td>
                      <div className="vendor-name-cell">
                        <div className="vendor-avatar">
                          <FaBuilding />
                        </div>

                        <div>
                          <strong>{vendor.name}</strong>
                          <span>
                            {vendor.companyName || "Individual Vendor"}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td>{vendor.contactPerson || "—"}</td>

                    <td>
                      <div className="vendor-contact-cell">
                        <span>{vendor.phone || "—"}</span>

                        {vendor.whatsapp && (
                          <small>
                            <FaWhatsapp />
                            {vendor.whatsapp}
                          </small>
                        )}
                      </div>
                    </td>

                    <td>
                      <div className="vendor-location-cell">
                        <FaMapMarkerAlt />
                        {vendor.city || "—"}
                      </div>
                    </td>

                    <td className="vendor-money">
                      {formatCurrency(vendor.openingBalance)}
                    </td>

                    <td>
                      <span
                        className={`vendor-status ${
                          vendor.status === "active"
                            ? "active"
                            : "inactive"
                        }`}
                      >
                        {vendor.status || "inactive"}
                      </span>
                    </td>

                    <td>
                      <div className="vendor-actions">
                        <button
                          title="Edit Vendor"
                          onClick={() => openEditModal(vendor)}
                        >
                          <FaEdit />
                        </button>

                        <button
                          className="vendor-toggle-btn"
                          title={
                            vendor.status === "active"
                              ? "Deactivate"
                              : "Activate"
                          }
                          onClick={() => toggleStatus(vendor)}
                        >
                          {vendor.status === "active"
                            ? "Disable"
                            : "Enable"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="vendors-table-footer">
          Showing {filteredVendors.length} of {vendors.length} vendors
        </div>
      </div>

      {modalOpen && (
        <div
          className="vendor-modal-overlay"
          onClick={() => !saving && setModalOpen(false)}
        >
          <div
            className="vendor-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="vendor-modal-header">
              <div>
                <h2>
                  {editingId ? "Edit Vendor" : "Add New Vendor"}
                </h2>

                <p>
                  Enter your supplier and company information.
                </p>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                disabled={saving}
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="vendor-form-section">
                <h3>Basic Information</h3>

                <div className="vendor-form-grid">
                  <div className="vendor-field">
                    <label>
                      Vendor Name <span>*</span>
                    </label>

                    <input
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      placeholder="Enter vendor name"
                      required
                    />
                  </div>

                  <div className="vendor-field">
                    <label>Company Name</label>

                    <input
                      name="companyName"
                      value={form.companyName}
                      onChange={handleChange}
                      placeholder="Enter company name"
                    />
                  </div>

                  <div className="vendor-field">
                    <label>Contact Person</label>

                    <input
                      name="contactPerson"
                      value={form.contactPerson}
                      onChange={handleChange}
                      placeholder="Enter contact person"
                    />
                  </div>

                  <div className="vendor-field">
                    <label>City</label>

                    <input
                      name="city"
                      value={form.city}
                      onChange={handleChange}
                      placeholder="Karachi"
                    />
                  </div>
                </div>
              </div>

              <div className="vendor-form-section">
                <h3>Contact Information</h3>

                <div className="vendor-form-grid">
                  <div className="vendor-field">
                    <label>Phone Number</label>

                    <input
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="+92 300 0000000"
                    />
                  </div>

                  <div className="vendor-field">
                    <label>WhatsApp Number</label>

                    <input
                      name="whatsapp"
                      value={form.whatsapp}
                      onChange={handleChange}
                      placeholder="+92 300 0000000"
                    />
                  </div>

                  <div className="vendor-field">
                    <label>Email Address</label>

                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="vendor@example.com"
                    />
                  </div>

                  <div className="vendor-field">
                    <label>Address</label>

                    <input
                      name="address"
                      value={form.address}
                      onChange={handleChange}
                      placeholder="Complete business address"
                    />
                  </div>
                </div>
              </div>

              <div className="vendor-form-section">
                <h3>Tax & Financial Information</h3>

                <div className="vendor-form-grid">
                  <div className="vendor-field">
                    <label>NTN</label>

                    <input
                      name="ntn"
                      value={form.ntn}
                      onChange={handleChange}
                      placeholder="Enter NTN"
                    />
                  </div>

                  <div className="vendor-field">
                    <label>STRN</label>

                    <input
                      name="strn"
                      value={form.strn}
                      onChange={handleChange}
                      placeholder="Enter STRN"
                    />
                  </div>

                  <div className="vendor-field">
                    <label>Opening Balance (PKR)</label>

                    <input
                      type="number"
                      name="openingBalance"
                      min="0"
                      step="0.01"
                      value={form.openingBalance}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="vendor-field">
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

                <div className="vendor-field vendor-remarks-field">
                  <label>Remarks</label>

                  <textarea
                    name="remarks"
                    value={form.remarks}
                    onChange={handleChange}
                    rows="3"
                    placeholder="Additional notes about this vendor..."
                  />
                </div>
              </div>

              <div className="vendor-modal-footer">
                <button
                  type="button"
                  className="vendor-cancel-btn"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="vendor-save-btn"
                  disabled={saving}
                >
                  <FaSave />

                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Vendor"
                      : "Save Vendor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}