"use client";

import { useState } from "react";

import {
  FaUserShield,
  FaPlus,
  FaEdit,
  FaTimes,
  FaSave,
  FaSpinner,
  FaSync,
  FaCheck,
  FaLock,
} from "react-icons/fa";

import "./roles.css";

const resources = [
  { id: "dashboard", label: "Dashboard" },
  { id: "products", label: "Products" },
  { id: "categories", label: "Categories" },
  { id: "brands", label: "Brands" },
  { id: "series", label: "Product Series" },
  { id: "warehouses", label: "Warehouses" },
  { id: "stock", label: "Stock Management" },
  { id: "transactions", label: "Transactions" },
  { id: "vendors", label: "Vendors" },
  { id: "clients", label: "Clients" },
  { id: "projects", label: "Projects" },
  { id: "reports", label: "Reports" },
];

const actions = [
  "view",
  "create",
  "edit",
  "delete",
  "approve",
  "export",
  "manage",
  "reverse",
];

const emptyForm = {
  name: "",
  description: "",
  permissions: [],
};

function getActionsForResource(resource) {
  if (resource === "transactions") {
    return actions;
  }

  return actions.filter((action) => action !== "reverse");
}

export default function RolesClient({ initialData }) {
  const [roles, setRoles] = useState(initialData?.roles || []);

  const [form, setForm] = useState(emptyForm);
  const [editingRole, setEditingRole] = useState(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState(null);

  async function loadRoles() {
    try {
      setLoading(true);

      const response = await fetch("/api/inventory/roles", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load roles."
        );
      }

      setRoles(data.roles || []);
    } catch (error) {
      setMessage({
        type: "error",
        text: error.message,
      });
    } finally {
      setLoading(false);
    }
  }

  function openCreateForm() {
    setEditingRole(null);
    setForm({
      ...emptyForm,
      permissions: [],
    });
    setMessage(null);
    setShowForm(true);
  }

  function openEditForm(role) {
    setEditingRole(role);

    setForm({
      name: role.name || "",
      description: role.description || "",
      permissions: (role.permissions || []).map((permission) => ({
        resource: permission.resource,
        actions: [...permission.actions],
      })),
    });

    setMessage(null);
    setShowForm(true);
  }

  function closeForm() {
    if (saving) return;

    setShowForm(false);
    setEditingRole(null);
    setForm({
      ...emptyForm,
      permissions: [],
    });
  }

  function hasAction(resource, action) {
    return Boolean(
      form.permissions.find(
        (permission) =>
          permission.resource === resource &&
          permission.actions.includes(action)
      )
    );
  }

  function togglePermission(resource, action) {
    if (
      action === "reverse" &&
      resource !== "transactions"
    ) {
      return;
    }

    setForm((previous) => {
      const permissions = [...previous.permissions];

      const index = permissions.findIndex(
        (permission) => permission.resource === resource
      );

      if (index === -1) {
        permissions.push({
          resource,
          actions: [action],
        });
      } else {
        const currentActions = [
          ...permissions[index].actions,
        ];

        if (currentActions.includes(action)) {
          const updatedActions = currentActions.filter(
            (item) => item !== action
          );

          if (updatedActions.length === 0) {
            permissions.splice(index, 1);
          } else {
            permissions[index] = {
              ...permissions[index],
              actions: updatedActions,
            };
          }
        } else {
          permissions[index] = {
            ...permissions[index],
            actions: [...currentActions, action],
          };
        }
      }

      return {
        ...previous,
        permissions,
      };
    });
  }

  function toggleAll(resource, checked) {
    const resourceActions = getActionsForResource(resource);

    setForm((previous) => {
      let permissions = previous.permissions.filter(
        (permission) => permission.resource !== resource
      );

      if (checked) {
        permissions.push({
          resource,
          actions: [...resourceActions],
        });
      }

      return {
        ...previous,
        permissions,
      };
    });
  }

  async function saveRole(event) {
    event.preventDefault();

    if (!form.name.trim()) {
      setMessage({
        type: "error",
        text: "Role name is required.",
      });
      return;
    }

    if (form.permissions.length === 0) {
      setMessage({
        type: "error",
        text: "Select at least one permission.",
      });
      return;
    }

    try {
      setSaving(true);
      setMessage(null);

      const isEditing = Boolean(editingRole);

      const response = await fetch(
        isEditing
          ? `/api/inventory/roles/${editingRole._id}`
          : "/api/inventory/roles",
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(form),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to save role."
        );
      }

      setShowForm(false);
      setEditingRole(null);
      setForm({
        ...emptyForm,
        permissions: [],
      });

      await loadRoles();

      setMessage({
        type: "success",
        text: isEditing
          ? "Role updated successfully."
          : "Role created successfully.",
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: error.message,
      });
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(role, status) {
    if (role.isSystem) return;

    if (
      !window.confirm(
        `Change ${role.name} status to ${status}?`
      )
    ) {
      return;
    }

    try {
      const response = await fetch(
        `/api/inventory/roles/${role._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to update role."
        );
      }

      await loadRoles();

      setMessage({
        type: "success",
        text: "Role status updated successfully.",
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: error.message,
      });
    }
  }

  return (
    <div className="roles-page">
      <div className="roles-heading">
        <div>
          <span className="roles-eyebrow">
            ACCESS CONTROL
          </span>

          <h1>Role Management</h1>

          <p>
            Create roles and control system permissions.
          </p>
        </div>

        <button
          type="button"
          className="roles-primary-btn"
          onClick={openCreateForm}
        >
          <FaPlus />
          Create New Role
        </button>
      </div>

      {message && (
        <div className={`roles-message ${message.type}`}>
          {message.text}

          <button
            type="button"
            onClick={() => setMessage(null)}
            aria-label="Close message"
          >
            <FaTimes />
          </button>
        </div>
      )}

      <div className="roles-summary">
        <div>
          <FaUserShield />

          <span>Total Roles</span>

          <strong>{roles.length}</strong>
        </div>

        <div>
          <FaCheck />

          <span>Active Roles</span>

          <strong>
            {roles.filter(
              (role) => role.status === "ACTIVE"
            ).length}
          </strong>
        </div>

        <div>
          <FaLock />

          <span>System Roles</span>

          <strong>
            {roles.filter((role) => role.isSystem).length}
          </strong>
        </div>
      </div>

      <div className="roles-list-card">
        <div className="roles-list-heading">
          <div>
            <h2>Available Roles</h2>

            <p>
              Manage permissions and account access.
            </p>
          </div>

          <button
            type="button"
            className="roles-refresh-btn"
            onClick={loadRoles}
            disabled={loading}
          >
            <FaSync
              className={loading ? "roles-spin" : ""}
            />
            Refresh
          </button>
        </div>

        <div className="roles-grid">
          {roles.map((role) => (
            <div className="roles-card" key={role._id}>
              <div className="roles-card-top">
                <div className="roles-card-icon">
                  <FaUserShield />
                </div>

                <span
                  className={`roles-status ${role.status?.toLowerCase()}`}
                >
                  {role.status}
                </span>
              </div>

              <h3>{role.name}</h3>

              <p>
                {role.description ||
                  "No description provided."}
              </p>

              <div className="roles-card-details">
                <span>
                  <strong>
                    {role.permissions?.length || 0}
                  </strong>
                  Permission Modules
                </span>

                {role.isSystem && (
                  <span className="roles-system-label">
                    <FaLock />
                    System Role
                  </span>
                )}
              </div>

              <div className="roles-card-actions">
                {!role.isSystem ? (
                  <>
                    <button
                      type="button"
                      className="roles-edit-btn"
                      onClick={() => openEditForm(role)}
                    >
                      <FaEdit />
                      Edit
                    </button>

                    <button
                      type="button"
                      className="roles-status-btn"
                      onClick={() =>
                        changeStatus(
                          role,
                          role.status === "ACTIVE"
                            ? "INACTIVE"
                            : "ACTIVE"
                        )
                      }
                    >
                      {role.status === "ACTIVE"
                        ? "Deactivate"
                        : "Activate"}
                    </button>
                  </>
                ) : (
                  <span className="roles-protected">
                    <FaLock />
                    Protected Role
                  </span>
                )}
              </div>
            </div>
          ))}

          {roles.length === 0 && (
            <div className="roles-empty">
              No roles found.
            </div>
          )}
        </div>
      </div>

      {showForm && (
        <div
          className="roles-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeForm();
            }
          }}
        >
          <div className="roles-modal">
            <div className="roles-modal-heading">
              <div>
                <h2>
                  {editingRole
                    ? "Edit Role"
                    : "Create New Role"}
                </h2>

                <p>
                  Configure role details and permissions.
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                aria-label="Close"
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={saveRole}>
              <div className="roles-form-details">
                <div>
                  <label>Role Name *</label>

                  <input
                    type="text"
                    value={form.name}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        name: event.target.value,
                      }))
                    }
                    placeholder="Example: Store Keeper"
                    required
                  />
                </div>

                <div>
                  <label>Description</label>

                  <textarea
                    value={form.description}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        description: event.target.value,
                      }))
                    }
                    rows={2}
                    placeholder="Describe the role responsibilities..."
                  />
                </div>
              </div>

              <div className="roles-permission-heading">
                <div>
                  <h3>Permissions</h3>

                  <p>
                    Select what this role can access and manage.
                  </p>
                </div>
              </div>

              <div className="roles-permission-table-wrapper">
                <table className="roles-permission-table">
                  <thead>
                    <tr>
                      <th>Module</th>

                      {actions.map((action) => (
                        <th key={action}>{action}</th>
                      ))}

                      <th>All</th>
                    </tr>
                  </thead>

                  <tbody>
                    {resources.map((resource) => {
                      const resourceActions =
                        getActionsForResource(resource.id);

                      const allSelected =
                        resourceActions.every((action) =>
                          hasAction(resource.id, action)
                        );

                      return (
                        <tr key={resource.id}>
                          <td>{resource.label}</td>

                          {actions.map((action) => {
                            const disabled =
                              action === "reverse" &&
                              resource.id !== "transactions";

                            return (
                              <td key={action}>
                                {disabled ? (
                                  <span aria-label="Not applicable">
                                    —
                                  </span>
                                ) : (
                                  <input
                                    type="checkbox"
                                    checked={hasAction(
                                      resource.id,
                                      action
                                    )}
                                    onChange={() =>
                                      togglePermission(
                                        resource.id,
                                        action
                                      )
                                    }
                                  />
                                )}
                              </td>
                            );
                          })}

                          <td>
                            <input
                              type="checkbox"
                              checked={allSelected}
                              onChange={(event) =>
                                toggleAll(
                                  resource.id,
                                  event.target.checked
                                )
                              }
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="roles-modal-footer">
                <button
                  type="button"
                  className="roles-cancel-btn"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="roles-primary-btn"
                  disabled={
                    saving ||
                    form.permissions.length === 0
                  }
                >
                  {saving ? (
                    <FaSpinner className="roles-spin" />
                  ) : (
                    <FaSave />
                  )}

                  {saving ? "Saving..." : "Save Role"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}