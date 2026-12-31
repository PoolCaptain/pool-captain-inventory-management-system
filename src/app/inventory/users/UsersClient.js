"use client";

import { useEffect, useState } from "react";

import {
  FaUsers,
  FaUserPlus,
  FaEdit,
  FaSearch,
  FaTimes,
  FaSave,
  FaSpinner,
  FaSync,
  FaUserShield,
  FaKey,
  FaUnlock,
  FaLock,
  FaCheckCircle,
  FaExclamationTriangle,
} from "react-icons/fa";

import "./users.css";

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  password: "",
  role: "",
};

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [form, setForm] = useState(emptyForm);

  const [editingUser, setEditingUser] = useState(null);
  const [resetUser, setResetUser] = useState(null);

  const [resetPassword, setResetPassword] = useState("");

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  const [showForm, setShowForm] = useState(false);

  const [message, setMessage] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);

      const [usersResponse, rolesResponse] = await Promise.all([
        fetch("/api/inventory/users", { cache: "no-store" }),
        fetch("/api/inventory/roles", { cache: "no-store" }),
      ]);

      const usersData = await usersResponse.json();
      const rolesData = await rolesResponse.json();

      if (!usersResponse.ok || !usersData.success) {
        throw new Error(usersData.message || "Unable to load users.");
      }

      if (!rolesResponse.ok || !rolesData.success) {
        throw new Error(rolesData.message || "Unable to load roles.");
      }

      setUsers(usersData.users || []);
      setRoles(rolesData.roles || []);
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
    setEditingUser(null);
    setForm(emptyForm);
    setMessage(null);
    setShowForm(true);
  }

  function openEditForm(user) {
    setEditingUser(user);

    setForm({
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      password: "",
      role: user.role?._id || "",
    });

    setMessage(null);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingUser(null);
    setForm(emptyForm);
  }

  function updateField(key, value) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  async function saveUser(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setMessage(null);

      const isEditing = Boolean(editingUser);

      const url = isEditing
        ? `/api/inventory/users/${editingUser._id}`
        : "/api/inventory/users";

      const payload = {
        name: form.name,
        email: form.email,
        phone: form.phone,
        role: form.role,
      };

      if (!isEditing) {
        payload.password = form.password;
      }

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save user.");
      }

      closeForm();
      await loadData();

      setMessage({
        type: "success",
        text: isEditing
          ? "User updated successfully."
          : "New user created successfully. They must change their password at first login.",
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

  async function changeStatus(user, status) {
    const action = status === "ACTIVE" ? "activate" : "deactivate";

    if (!window.confirm(`Are you sure you want to ${action} this user?`)) {
      return;
    }

    try {
      const response = await fetch(`/api/inventory/users/${user._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update account.");
      }

      await loadData();

      setMessage({
        type: "success",
        text: `User ${action}d successfully.`,
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: error.message,
      });
    }
  }

  function openResetPassword(user) {
    setResetUser(user);
    setResetPassword("");
    setMessage(null);
  }

  function closeResetPassword() {
    setResetUser(null);
    setResetPassword("");
  }

  async function handlePasswordReset(event) {
    event.preventDefault();

    if (!resetUser || !resetPassword) return;

    if (
      !window.confirm(
        `Reset the password for ${resetUser.name}? Their existing sessions will be terminated and they must change this password at their next login.`
      )
    ) {
      return;
    }

    try {
      setResetting(true);

      const response = await fetch(
        `/api/inventory/users/${resetUser._id}/password`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            password: resetPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to reset password.");
      }

      closeResetPassword();

      await loadData();

      setMessage({
        type: "success",
        text: `Password reset successfully for ${resetUser.name}. The user must change it at their next login.`,
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: error.message,
      });
    } finally {
      setResetting(false);
    }
  }

  async function unlockUser(user) {
    if (
      !window.confirm(
        `Unlock ${user.name}'s account and clear failed login attempts?`
      )
    ) {
      return;
    }

    try {
      const response = await fetch(`/api/inventory/users/${user._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "UNLOCK",
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to unlock account.");
      }

      await loadData();

      setMessage({
        type: "success",
        text: `${user.name}'s account has been unlocked.`,
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: error.message,
      });
    }
  }

  const filteredUsers = users.filter((user) => {
    const value = search.toLowerCase();

    return (
      user.name?.toLowerCase().includes(value) ||
      user.email?.toLowerCase().includes(value) ||
      user.phone?.toLowerCase().includes(value) ||
      user.role?.name?.toLowerCase().includes(value)
    );
  });

  const activeUsers = users.filter(
    (user) => user.status === "ACTIVE"
  ).length;

  const lockedUsers = users.filter(
    (user) =>
      user.status === "LOCKED" ||
      user.isTemporarilyLocked
  ).length;

  if (loading) {
    return (
      <div className="users-loading">
        <FaSpinner className="users-spin" />
        <p>Loading User Management...</p>
      </div>
    );
  }

  return (
    <div className="users-page">
      <div className="users-heading">
        <div>
          <span className="users-eyebrow">
            SYSTEM ADMINISTRATION
          </span>

          <h1>User Management</h1>

          <p>
            Manage system users, accounts, passwords and assigned roles.
          </p>
        </div>

        <button
          className="users-primary-btn"
          onClick={openCreateForm}
        >
          <FaUserPlus />
          Add New User
        </button>
      </div>

      {message && (
        <div className={`users-message ${message.type}`}>
          {message.text}

          <button onClick={() => setMessage(null)}>
            <FaTimes />
          </button>
        </div>
      )}

      <div className="users-summary">
        <div className="users-summary-card">
          <div className="users-summary-icon">
            <FaUsers />
          </div>

          <div>
            <span>Total Users</span>
            <strong>{users.length}</strong>
          </div>
        </div>

        <div className="users-summary-card">
          <div className="users-summary-icon active-icon">
            <FaUserShield />
          </div>

          <div>
            <span>Active Users</span>
            <strong>{activeUsers}</strong>
          </div>
        </div>

        <div className="users-summary-card">
          <div className="users-summary-icon">
            <FaLock />
          </div>

          <div>
            <span>Locked Accounts</span>
            <strong>{lockedUsers}</strong>
          </div>
        </div>

        <div className="users-summary-card">
          <div className="users-summary-icon">
            <FaUserPlus />
          </div>

          <div>
            <span>Available Roles</span>
            <strong>{roles.length}</strong>
          </div>
        </div>
      </div>

      <div className="users-table-card">
        <div className="users-table-heading">
          <div>
            <h2>Registered Users</h2>
            <p>View and manage user accounts.</p>
          </div>

          <button
            className="users-refresh-btn"
            onClick={loadData}
          >
            <FaSync />
            Refresh
          </button>
        </div>

        <div className="users-search">
          <FaSearch />

          <input
            type="text"
            placeholder="Search by name, email, phone or role..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="users-table-wrapper">
          <table className="users-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Role</th>
                <th>Status</th>
                <th>Security</th>
                <th>Last Login</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredUsers.map((user) => (
                <tr key={user._id}>
                  <td>
                    <div className="users-user-name">
                      <div className="users-avatar">
                        {user.name?.charAt(0)?.toUpperCase() || "U"}
                      </div>

                      <div>
                        <strong>{user.name}</strong>

                        {user.isSuperAdmin && (
                          <small>Super Admin</small>
                        )}
                      </div>
                    </div>
                  </td>

                  <td>{user.email}</td>

                  <td>{user.phone || "—"}</td>

                  <td>{user.role?.name || "No Role"}</td>

                  <td>
                    <span
                      className={`users-status ${user.status?.toLowerCase()}`}
                    >
                      {user.status}
                    </span>
                  </td>

                  <td>
                    {user.mustChangePassword ? (
                      <span style={styles.securityWarning}>
                        <FaExclamationTriangle />
                        Change Required
                      </span>
                    ) : user.isTemporarilyLocked ? (
                      <span style={styles.securityDanger}>
                        <FaLock />
                        Temporarily Locked
                      </span>
                    ) : (
                      <span style={styles.securitySafe}>
                        <FaCheckCircle />
                        Secure
                      </span>
                    )}
                  </td>

                  <td>
                    {user.lastLoginAt
                      ? new Date(user.lastLoginAt).toLocaleString()
                      : "Never"}
                  </td>

                  <td>
                    <div className="users-actions">
                      {!user.isSuperAdmin && (
                        <>
                          <button
                            className="users-edit-btn"
                            title="Edit User"
                            onClick={() => openEditForm(user)}
                          >
                            <FaEdit />
                          </button>

                          <button
                            type="button"
                            title="Reset Password"
                            onClick={() => openResetPassword(user)}
                            style={styles.actionButton}
                          >
                            <FaKey />
                          </button>

                          {(user.isTemporarilyLocked ||
                            user.status === "LOCKED") && (
                            <button
                              type="button"
                              title="Unlock Account"
                              onClick={() => unlockUser(user)}
                              style={styles.unlockButton}
                            >
                              <FaUnlock />
                            </button>
                          )}

                          <button
                            className={
                              user.status === "ACTIVE"
                                ? "users-deactivate-btn"
                                : "users-activate-btn"
                            }
                            title={
                              user.status === "ACTIVE"
                                ? "Deactivate"
                                : "Activate"
                            }
                            onClick={() =>
                              changeStatus(
                                user,
                                user.status === "ACTIVE"
                                  ? "INACTIVE"
                                  : "ACTIVE"
                              )
                            }
                          >
                            {user.status === "ACTIVE"
                              ? "Disable"
                              : "Enable"}
                          </button>
                        </>
                      )}

                      {user.isSuperAdmin && (
                        <span className="users-protected-label">
                          Protected
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan="8" className="users-empty">
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="users-modal-overlay">
          <div className="users-modal">
            <div className="users-modal-heading">
              <div>
                <h2>
                  {editingUser ? "Edit User" : "Create New User"}
                </h2>

                <p>
                  {editingUser
                    ? "Update user information and role."
                    : "Create an account for a new system user."}
                </p>
              </div>

              <button onClick={closeForm}>
                <FaTimes />
              </button>
            </div>

            <form onSubmit={saveUser}>
              <div className="users-form-grid">
                <div className="users-form-field">
                  <label>Full Name *</label>

                  <input
                    type="text"
                    value={form.name}
                    onChange={(event) =>
                      updateField("name", event.target.value)
                    }
                    required
                  />
                </div>

                <div className="users-form-field">
                  <label>Email Address *</label>

                  <input
                    type="email"
                    value={form.email}
                    onChange={(event) =>
                      updateField("email", event.target.value)
                    }
                    required
                  />
                </div>

                <div className="users-form-field">
                  <label>Phone Number</label>

                  <input
                    type="text"
                    value={form.phone}
                    onChange={(event) =>
                      updateField("phone", event.target.value)
                    }
                  />
                </div>

                {!editingUser && (
                  <div className="users-form-field">
                    <label>Initial Password *</label>

                    <input
                      type="password"
                      value={form.password}
                      onChange={(event) =>
                        updateField("password", event.target.value)
                      }
                      minLength={10}
                      required
                    />

                    <small>
                      Minimum 10 characters, including uppercase,
                      lowercase, number and special character.
                      The user must change this password at first login.
                    </small>
                  </div>
                )}

                <div className="users-form-field full-width">
                  <label>Assign Role *</label>

                  <select
                    value={form.role}
                    onChange={(event) =>
                      updateField("role", event.target.value)
                    }
                    required
                  >
                    <option value="">Select a role</option>

                    {roles.map((role) => (
                      <option key={role._id} value={role._id}>
                        {role.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="users-modal-footer">
                <button
                  type="button"
                  className="users-cancel-btn"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="users-primary-btn"
                  disabled={saving}
                >
                  {saving ? (
                    <FaSpinner className="users-spin" />
                  ) : (
                    <FaSave />
                  )}

                  {saving ? "Saving..." : "Save User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {resetUser && (
        <div className="users-modal-overlay">
          <div className="users-modal">
            <div className="users-modal-heading">
              <div>
                <h2>Reset User Password</h2>

                <p>
                  Set a temporary password for {resetUser.name}.
                </p>
              </div>

              <button
                onClick={closeResetPassword}
                disabled={resetting}
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handlePasswordReset}>
              <div style={styles.resetNotice}>
                <FaExclamationTriangle />

                <span>
                  All existing sessions for this user will be terminated.
                  The user must change this temporary password at their
                  next login.
                </span>
              </div>

              <div className="users-form-field">
                <label>New Temporary Password *</label>

                <input
                  type="password"
                  value={resetPassword}
                  onChange={(event) =>
                    setResetPassword(event.target.value)
                  }
                  placeholder="Enter temporary password"
                  minLength={10}
                  maxLength={72}
                  autoComplete="new-password"
                  required
                />

                <small>
                  Minimum 10 characters, including uppercase,
                  lowercase, number and special character.
                </small>
              </div>

              <div className="users-modal-footer">
                <button
                  type="button"
                  className="users-cancel-btn"
                  onClick={closeResetPassword}
                  disabled={resetting}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="users-primary-btn"
                  disabled={resetting}
                >
                  {resetting ? (
                    <FaSpinner className="users-spin" />
                  ) : (
                    <FaKey />
                  )}

                  {resetting ? "Resetting..." : "Reset Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  actionButton: {
    border: "1px solid #dce5ed",
    background: "#edf7fc",
    color: "#087da5",
    borderRadius: "6px",
    padding: "8px 10px",
    cursor: "pointer",
  },

  unlockButton: {
    border: "1px solid #b9e5cb",
    background: "#e9f8ef",
    color: "#168044",
    borderRadius: "6px",
    padding: "8px 10px",
    cursor: "pointer",
  },

  securityWarning: {
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    color: "#b7791f",
    fontSize: "11px",
    fontWeight: 700,
    whiteSpace: "nowrap",
  },

  securityDanger: {
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    color: "#c0392b",
    fontSize: "11px",
    fontWeight: 700,
    whiteSpace: "nowrap",
  },

  securitySafe: {
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    color: "#168044",
    fontSize: "11px",
    fontWeight: 700,
    whiteSpace: "nowrap",
  },

  resetNotice: {
    display: "flex",
    alignItems: "flex-start",
    gap: "10px",
    background: "#fff8e8",
    color: "#966316",
    border: "1px solid #f4dfb4",
    borderRadius: "8px",
    padding: "13px",
    fontSize: "12px",
    lineHeight: 1.6,
    marginBottom: "20px",
  },
};