"use client";

import { useState } from "react";

import {
  FaPlus,
  FaSearch,
  FaEdit,
  FaTrash,
  FaTimes,
  FaSave,
  FaProjectDiagram,
  FaBuilding,
  FaMapMarkerAlt,
  FaCalendarAlt,
  FaClipboardList,
  FaCheckCircle,
  FaClock,
  FaPauseCircle,
  FaExclamationCircle,
} from "react-icons/fa";

import "./projects.css";

const initialForm = {
  projectName: "",
  client: "",
  projectType: "POOL_CONSTRUCTION",
  siteContactPerson: "",
  siteContactNumber: "",
  siteAddress: "",
  city: "Karachi",
  startDate: "",
  expectedCompletionDate: "",
  actualCompletionDate: "",
  status: "PLANNING",
  description: "",
  notes: "",
};

const projectTypes = [
  { value: "POOL_CONSTRUCTION", label: "Pool Construction" },
  { value: "POOL_MAINTENANCE", label: "Pool Maintenance" },
  { value: "POOL_REPAIR", label: "Pool Repair" },
  { value: "EQUIPMENT_SUPPLY", label: "Equipment Supply" },
  { value: "RENOVATION", label: "Renovation" },
  { value: "OTHER", label: "Other" },
];

const projectStatuses = [
  { value: "PLANNING", label: "Planning" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "ON_HOLD", label: "On Hold" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

function formatDate(date) {
  if (!date) return "";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "";

  return parsedDate.toISOString().split("T")[0];
}

function getStatusClass(status) {
  return (status || "PLANNING")
    .toLowerCase()
    .replaceAll("_", "-");
}

function getTypeLabel(type) {
  return (
    projectTypes.find((item) => item.value === type)?.label ||
    type ||
    "Other"
  );
}

export default function ProjectsClient({ initialData }) {
  const [projects, setProjects] = useState(
    initialData?.projects || []
  );

  const [clients, setClients] = useState(
    initialData?.clients || []
  );

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [clientFilter, setClientFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState(initialForm);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Refresh projects after create, update or delete.
  async function fetchProjects() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/inventory/projects", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load projects.");
      }

      setProjects(data.projects || []);
    } catch (err) {
      console.error("FETCH PROJECTS ERROR:", err);
      setError(err.message || "Unable to load projects.");
    } finally {
      setLoading(false);
    }
  }

  function updateField(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function openCreateModal() {
    setEditingId(null);
    setForm({ ...initialForm });
    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  function openEditModal(project) {
    setEditingId(project._id);

    setForm({
      projectName: project.projectName || "",
      client: project.client?._id || "",
      projectType: project.projectType || "OTHER",
      siteContactPerson: project.siteContactPerson || "",
      siteContactNumber: project.siteContactNumber || "",
      siteAddress: project.siteAddress || "",
      city: project.city || "Karachi",
      startDate: formatDate(project.startDate),
      expectedCompletionDate: formatDate(
        project.expectedCompletionDate
      ),
      actualCompletionDate: formatDate(
        project.actualCompletionDate
      ),
      status: project.status || "PLANNING",
      description: project.description || "",
      notes: project.notes || "",
    });

    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;

    setModalOpen(false);
    setEditingId(null);
    setForm({ ...initialForm });
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!form.projectName.trim()) {
      setError("Please enter a project name.");
      return;
    }

    if (!form.client) {
      setError("Please select a client or company.");
      return;
    }

    if (
      form.expectedCompletionDate &&
      form.startDate &&
      form.expectedCompletionDate < form.startDate
    ) {
      setError(
        "Expected completion date cannot be before the start date."
      );
      return;
    }

    try {
      setSaving(true);
      setError("");

      const url = editingId
        ? `/api/inventory/projects/${editingId}`
        : "/api/inventory/projects";

      const method = editingId ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save project.");
      }

      setSuccess(
        editingId
          ? "Project updated successfully."
          : "Project registered successfully."
      );

      setModalOpen(false);
      setEditingId(null);
      setForm({ ...initialForm });

      await fetchProjects();
    } catch (err) {
      console.error("SAVE PROJECT ERROR:", err);
      setError(err.message || "Unable to save project.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(project) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${project.projectName}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      const response = await fetch(
        `/api/inventory/projects/${project._id}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete project.");
      }

      setSuccess("Project deleted successfully.");

      await fetchProjects();
    } catch (err) {
      console.error("DELETE PROJECT ERROR:", err);
      setError(err.message || "Unable to delete project.");
    }
  }

  const selectedClient = clients.find(
    (client) => client._id === form.client
  );

  const filteredProjects = projects.filter((project) => {
    const searchText = search.toLowerCase().trim();

    const matchesSearch =
      !searchText ||
      project.projectName?.toLowerCase().includes(searchText) ||
      project.projectCode?.toLowerCase().includes(searchText) ||
      project.client?.name?.toLowerCase().includes(searchText) ||
      project.siteAddress?.toLowerCase().includes(searchText) ||
      project.city?.toLowerCase().includes(searchText);

    const matchesStatus =
      statusFilter === "ALL" ||
      project.status === statusFilter;

    const matchesType =
      typeFilter === "ALL" ||
      project.projectType === typeFilter;

    const matchesClient =
      clientFilter === "ALL" ||
      project.client?._id === clientFilter;

    return (
      matchesSearch &&
      matchesStatus &&
      matchesType &&
      matchesClient
    );
  });

  const totalProjects = projects.length;

  const planningProjects = projects.filter(
    (project) => project.status === "PLANNING"
  ).length;

  const ongoingProjects = projects.filter(
    (project) => project.status === "IN_PROGRESS"
  ).length;

  const completedProjects = projects.filter(
    (project) => project.status === "COMPLETED"
  ).length;

  const onHoldProjects = projects.filter(
    (project) => project.status === "ON_HOLD"
  ).length;

  return (
    <div className="projects-page">

      {/* Page Heading */}
      <div className="projects-heading">
        <div>
          <div className="projects-breadcrumb">
            Inventory <span>/</span> Contacts & Projects <span>/</span>{" "}
            Projects
          </div>

          <h1>Project Management</h1>

          <p>
            Manage construction, maintenance, repair and equipment
            supply projects.
          </p>
        </div>

        <button
          type="button"
          className="projects-add-btn"
          onClick={openCreateModal}
        >
          <FaPlus />
          New Project
        </button>
      </div>

      {/* Notifications */}
      {error && !modalOpen && (
        <div className="projects-alert projects-alert-error">
          <FaExclamationCircle />
          {error}
        </div>
      )}

      {success && (
        <div className="projects-alert projects-alert-success">
          <FaCheckCircle />
          {success}

          <button onClick={() => setSuccess("")}>
            <FaTimes />
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="projects-stats">

        <div className="projects-stat-card">
          <div className="projects-stat-icon">
            <FaProjectDiagram />
          </div>

          <div>
            <span>Total Projects</span>
            <h2>{totalProjects}</h2>
          </div>
        </div>

        <div className="projects-stat-card">
          <div className="projects-stat-icon planning">
            <FaClock />
          </div>

          <div>
            <span>Planning</span>
            <h2>{planningProjects}</h2>
          </div>
        </div>

        <div className="projects-stat-card">
          <div className="projects-stat-icon ongoing">
            <FaClipboardList />
          </div>

          <div>
            <span>In Progress</span>
            <h2>{ongoingProjects}</h2>
          </div>
        </div>

        <div className="projects-stat-card">
          <div className="projects-stat-icon completed">
            <FaCheckCircle />
          </div>

          <div>
            <span>Completed</span>
            <h2>{completedProjects}</h2>
          </div>
        </div>

        <div className="projects-stat-card">
          <div className="projects-stat-icon on-hold">
            <FaPauseCircle />
          </div>

          <div>
            <span>On Hold</span>
            <h2>{onHoldProjects}</h2>
          </div>
        </div>

      </div>

      {/* Filters */}
      <div className="projects-toolbar">

        <div className="projects-search">
          <FaSearch />

          <input
            type="text"
            placeholder="Search project, code, client or location..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="ALL">All Statuses</option>

          {projectStatuses.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(event) => setTypeFilter(event.target.value)}
        >
          <option value="ALL">All Project Types</option>

          {projectTypes.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>

        <select
          value={clientFilter}
          onChange={(event) => setClientFilter(event.target.value)}
        >
          <option value="ALL">All Clients</option>

          {clients.map((client) => (
            <option key={client._id} value={client._id}>
              {client.name}
            </option>
          ))}
        </select>

      </div>

      {/* Projects Table */}
      <div className="projects-table-card">

        <div className="projects-table-header">
          <div>
            <h3>Registered Projects</h3>
            <p>{filteredProjects.length} projects found</p>
          </div>
        </div>

        <div className="projects-table-wrapper">

          <table className="projects-table">

            <thead>
              <tr>
                <th>PROJECT</th>
                <th>CLIENT / COMPANY</th>
                <th>PROJECT TYPE</th>
                <th>SITE LOCATION</th>
                <th>START DATE</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan="7" className="projects-empty">
                    Loading projects...
                  </td>
                </tr>
              ) : filteredProjects.length === 0 ? (
                <tr>
                  <td colSpan="7" className="projects-empty">
                    <FaProjectDiagram />
                    <strong>No projects found</strong>
                    <span>
                      Register a new project to get started.
                    </span>
                  </td>
                </tr>
              ) : (
                filteredProjects.map((project) => (
                  <tr key={project._id}>

                    <td>
                      <div className="projects-name-cell">
                        <strong>{project.projectName}</strong>
                        <span>{project.projectCode}</span>
                      </div>
                    </td>

                    <td>
                      <div className="projects-client-cell">
                        <FaBuilding />

                        <div>
                          <strong>
                            {project.client?.name ||
                              "Client unavailable"}
                          </strong>

                          <span>
                            {project.client?.clientCode || ""}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td>{getTypeLabel(project.projectType)}</td>

                    <td>
                      <div className="projects-location-cell">
                        <FaMapMarkerAlt />

                        <span>
                          {project.siteAddress || "—"}
                          {project.city ? `, ${project.city}` : ""}
                        </span>
                      </div>
                    </td>

                    <td>
                      {project.startDate
                        ? new Date(
                            project.startDate
                          ).toLocaleDateString()
                        : "—"}
                    </td>

                    <td>
                      <span
                        className={`projects-status ${getStatusClass(
                          project.status
                        )}`}
                      >
                        {projectStatuses.find(
                          (item) => item.value === project.status
                        )?.label || project.status}
                      </span>
                    </td>

                    <td>
                      <div className="projects-actions">

                        <button
                          type="button"
                          title="Edit Project"
                          onClick={() => openEditModal(project)}
                        >
                          <FaEdit />
                        </button>

                        <button
                          type="button"
                          title="Delete Project"
                          className="delete"
                          onClick={() => handleDelete(project)}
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

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="projects-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >

          <div className="projects-modal">

            <div className="projects-modal-header">
              <div>
                <h2>
                  {editingId
                    ? "Edit Project"
                    : "Register New Project"}
                </h2>

                <p>
                  Enter project details and select the registered
                  client.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <div className="projects-form-body">

                {error && (
                  <div className="projects-alert projects-alert-error">
                    <FaExclamationCircle />
                    {error}
                  </div>
                )}

                {/* Project Information */}
                <div className="projects-form-section">
                  <h3>
                    <FaProjectDiagram />
                    Project Information
                  </h3>

                  <div className="projects-form-grid">

                    <div className="projects-form-group full">
                      <label>
                        Project Name <span>*</span>
                      </label>

                      <input
                        type="text"
                        name="projectName"
                        value={form.projectName}
                        onChange={updateField}
                        placeholder="Enter project name"
                        required
                      />
                    </div>

                    <div className="projects-form-group">
                      <label>
                        Project Type <span>*</span>
                      </label>

                      <select
                        name="projectType"
                        value={form.projectType}
                        onChange={updateField}
                      >
                        {projectTypes.map((type) => (
                          <option
                            key={type.value}
                            value={type.value}
                          >
                            {type.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="projects-form-group">
                      <label>Project Status</label>

                      <select
                        name="status"
                        value={form.status}
                        onChange={updateField}
                      >
                        {projectStatuses.map((status) => (
                          <option
                            key={status.value}
                            value={status.value}
                          >
                            {status.label}
                          </option>
                        ))}
                      </select>
                    </div>

                  </div>
                </div>

                {/* Client Information */}
                <div className="projects-form-section">
                  <h3>
                    <FaBuilding />
                    Client / Company Information
                  </h3>

                  <div className="projects-form-grid">

                    <div className="projects-form-group full">
                      <label>
                        Select Client / Company <span>*</span>
                      </label>

                      <select
                        name="client"
                        value={form.client}
                        onChange={updateField}
                        required
                      >
                        <option value="">
                          Select registered client
                        </option>

                        {clients.map((client) => (
                          <option
                            key={client._id}
                            value={client._id}
                          >
                            {client.name} ({client.clientCode})
                          </option>
                        ))}
                      </select>

                      {clients.length === 0 && (
                        <small>
                          No active clients found. Register a client
                          first.
                        </small>
                      )}
                    </div>

                    {selectedClient && (
                      <div className="projects-selected-client full">

                        <div>
                          <span>Selected Company / Client</span>
                          <strong>{selectedClient.name}</strong>
                        </div>

                        <div>
                          <span>Client Code</span>
                          <strong>
                            {selectedClient.clientCode}
                          </strong>
                        </div>

                        <div>
                          <span>Contact Number</span>
                          <strong>
                            {selectedClient.phone || "—"}
                          </strong>
                        </div>

                        <div>
                          <span>Contact Person</span>
                          <strong>
                            {selectedClient.contactPerson || "—"}
                          </strong>
                        </div>

                      </div>
                    )}

                  </div>
                </div>

                {/* Site Information */}
                <div className="projects-form-section">
                  <h3>
                    <FaMapMarkerAlt />
                    Project Site Information
                  </h3>

                  <div className="projects-form-grid">

                    <div className="projects-form-group">
                      <label>Site Contact Person</label>

                      <input
                        type="text"
                        name="siteContactPerson"
                        value={form.siteContactPerson}
                        onChange={updateField}
                        placeholder="Site contact person"
                      />
                    </div>

                    <div className="projects-form-group">
                      <label>Site Contact Number</label>

                      <input
                        type="text"
                        name="siteContactNumber"
                        value={form.siteContactNumber}
                        onChange={updateField}
                        placeholder="Site phone number"
                      />
                    </div>

                    <div className="projects-form-group full">
                      <label>Site Address</label>

                      <textarea
                        name="siteAddress"
                        value={form.siteAddress}
                        onChange={updateField}
                        placeholder="Enter complete project site address"
                        rows="2"
                      />
                    </div>

                    <div className="projects-form-group">
                      <label>City</label>

                      <input
                        type="text"
                        name="city"
                        value={form.city}
                        onChange={updateField}
                        placeholder="Karachi"
                      />
                    </div>

                  </div>
                </div>

                {/* Timeline */}
                <div className="projects-form-section">
                  <h3>
                    <FaCalendarAlt />
                    Project Timeline
                  </h3>

                  <div className="projects-form-grid">

                    <div className="projects-form-group">
                      <label>Start Date</label>

                      <input
                        type="date"
                        name="startDate"
                        value={form.startDate}
                        onChange={updateField}
                      />
                    </div>

                    <div className="projects-form-group">
                      <label>Expected Completion Date</label>

                      <input
                        type="date"
                        name="expectedCompletionDate"
                        value={form.expectedCompletionDate}
                        onChange={updateField}
                        min={form.startDate || undefined}
                      />
                    </div>

                    <div className="projects-form-group">
                      <label>Actual Completion Date</label>

                      <input
                        type="date"
                        name="actualCompletionDate"
                        value={form.actualCompletionDate}
                        onChange={updateField}
                      />
                    </div>

                  </div>
                </div>

                {/* Additional Information */}
                <div className="projects-form-section">
                  <h3>
                    <FaClipboardList />
                    Additional Information
                  </h3>

                  <div className="projects-form-grid">

                    <div className="projects-form-group full">
                      <label>Project Description</label>

                      <textarea
                        name="description"
                        value={form.description}
                        onChange={updateField}
                        placeholder="Describe the project..."
                        rows="3"
                      />
                    </div>

                    <div className="projects-form-group full">
                      <label>Internal Notes</label>

                      <textarea
                        name="notes"
                        value={form.notes}
                        onChange={updateField}
                        placeholder="Additional internal notes..."
                        rows="3"
                      />
                    </div>

                  </div>
                </div>

              </div>

              {/* Modal Footer */}
              <div className="projects-modal-footer">

                <button
                  type="button"
                  className="projects-cancel-btn"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="projects-save-btn"
                  disabled={saving || clients.length === 0}
                >
                  {saving ? (
                    "Saving..."
                  ) : (
                    <>
                      <FaSave />
                      {editingId
                        ? "Update Project"
                        : "Save Project"}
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