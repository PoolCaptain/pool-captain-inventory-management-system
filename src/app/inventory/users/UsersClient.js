"use client";

import { useMemo, useState } from "react";

import {
  FaUsers,
  FaUserCheck,
  FaUserPlus,
  FaSearch,
  FaSyncAlt,
  FaEdit,
  FaTimes,
  FaSpinner,
  FaUnlock,
  FaLock,
  FaCheck,
} from "react-icons/fa";

import "./users.css";

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  password: "",
  role: "",
  status: "ACTIVE",
};

export default function UsersClient({ initialData }) {
  const [users, setUsers] = useState(initialData?.users || []);
  const [roles, setRoles] = useState(initialData?.roles || []);

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  const [form, setForm] = useState(EMPTY_FORM);

  const [message, setMessage] = useState(null);

  const activeRoles = useMemo(
    () => roles.filter((role) => role.status === "ACTIVE"),
    [roles]
  );

  const activeUsers = users.filter(
    (user) => user.status === "ACTIVE"
  ).length;

  const inactiveUsers = users.filter(
    (user) => user.status !== "ACTIVE"
  ).length;

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return users;

    return users.filter((user) => {
      const values = [
        user.name,
        user.email,
        user.phone,
        user.role?.name,
        user.status,
      ];

      return values.some((value) =>
        String(value || "").toLowerCase().includes(query)
      );
    });
  }, [users, search]);

  function showMessage(type, text) {
    setMessage({ type, text });
  }

  async function loadUsers() {
    setLoading(true);

    try {
      const [usersResponse, rolesResponse] = await Promise.all([
        fetch("/api/inventory/users", {
          cache: "no-store",
        }),
        fetch("/api/inventory/roles", {
          cache: "no-store",
        }),
      ]);

      const usersData = await usersResponse.json();
      const rolesData = await rolesResponse.json();

      if (!usersResponse.ok || !usersData.success) {
        throw new Error(
          usersData.message || "Unable to load users."
        );
      }

      if (!rolesResponse.ok || !rolesData.success) {
        throw new Error(
          rolesData.message || "Unable to load roles."
        );
      }

      const now = new Date();

      setUsers(
        (usersData.users || []).map((user) => ({
          ...user,
          isTemporarilyLocked:
            Boolean(user.lockUntil) &&
            new Date(user.lockUntil) > now,
        }))
      );

      setRoles(rolesData.roles || []);
    } catch (error) {
      showMessage("error", error.message);
    } finally {
      setLoading(false);
    }
  }

  function openCreateModal() {
    setEditingUser(null);

    setForm({
      ...EMPTY_FORM,
      role: activeRoles[0]?._id || "",
    });

    setModalOpen(true);
    setMessage(null);
  }

  function openEditModal(user) {
    setEditingUser(user);

    setForm({
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      password: "",
      role: user.role?._id || "",
      status: user.status || "ACTIVE",
    });

    setModalOpen(true);
    setMessage(null);
  }

  function closeModal() {
    if (saving) return;

    setModalOpen(false);
    setEditingUser(null);
    setForm(EMPTY_FORM);
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!form.name.trim()) {
      showMessage("error", "Please enter the user's name.");
      return;
    }

    if (!form.email.trim()) {
      showMessage("error", "Please enter an email address.");
      return;
    }

    if (!form.role) {
      showMessage("error", "Please select a role.");
      return;
    }

    if (!editingUser && !form.password) {
      showMessage("error", "Please enter an initial password.");
      return;
    }

    setSaving(true);
    setMessage(null);

    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        role: form.role,
      };

      let url = "/api/inventory/users";
      let method = "POST";

      if (editingUser) {
        url = `/api/inventory/users/${editingUser._id}`;
        method = "PUT";

        payload.status = form.status;
      } else {
        payload.password = form.password;
      }

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to save user."
        );
      }

      setModalOpen(false);
      setEditingUser(null);
      setForm(EMPTY_FORM);

      showMessage(
        "success",
        data.message || "User saved successfully."
      );

      await loadUsers();
    } catch (error) {
      showMessage("error", error.message);
    } finally {
      setSaving(false);
    }
  }

  async function updateUserStatus(user, status) {
    const action =
      status === "ACTIVE" ? "activate" : "deactivate";

    if (
      !window.confirm(
        `Are you sure you want to ${action} ${user.name}?`
      )
    ) {
      return;
    }

    try {
      const response = await fetch(
        `/api/inventory/users/${user._id}`,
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
          data.message || "Unable to update user status."
        );
      }

      showMessage(
        "success",
        data.message || "User status updated."
      );

      await loadUsers();
    } catch (error) {
      showMessage("error", error.message);
    }
  }

  async function unlockUser(user) {
    if (
      !window.confirm(
        `Are you sure you want to unlock ${user.name}'s account?`
      )
    ) {
      return;
    }

    try {
      const response = await fetch(
        `/api/inventory/users/${user._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "UNLOCK",
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to unlock user."
        );
      }

      showMessage(
        "success",
        data.message || "User account unlocked."
      );

      await loadUsers();
    } catch (error) {
      showMessage("error", error.message);
    }
  }

  function getInitials(name) {
    return String(name || "U")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("");
  }

  function formatDate(date) {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-PK", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <div className="users-page">
      <div className="users-heading">
        <div>
          <span className="users-eyebrow">
            USER MANAGEMENT
          </span>

          <h1>Users</h1>

          <p>
            Manage employee accounts, access and assigned roles.
          </p>
        </div>

        <button
          type="button"
          className="users-primary-btn"
          onClick={openCreateModal}
        >
          <FaUserPlus />
          Add New User
        </button>
      </div>

      {message && (
        <div className={`users-message ${message.type}`}>
          <span>{message.text}</span>

          <button
            type="button"
            onClick={() => setMessage(null)}
            aria-label="Close message"
          >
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
            <FaUserCheck />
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
            <span>Inactive / Locked</span>
            <strong>{inactiveUsers}</strong>
          </div>
        </div>
      </div>

      <div className="users-table-card">
        <div className="users-table-heading">
          <div>
            <h2>System Users</h2>

            <p>
              View and manage registered system users.
            </p>
          </div>

          <button
            type="button"
            className="users-refresh-btn"
            onClick={loadUsers}
            disabled={loading}
          >
            <FaSyncAlt className={loading ? "users-spin" : ""} />
            Refresh
          </button>
        </div>

        <div className="users-search">
          <FaSearch />

          <input
            type="search"
            placeholder="Search name, email, phone or role..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="users-table-wrapper">
          <table className="users-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Phone</th>
                <th>Role</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="6" className="users-empty">
                    {loading
                      ? "Loading users..."
                      : "No users found."}
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const protectedUser =
                    user.isSuperAdmin === true;

                  const temporarilyLocked =
                    user.isTemporarilyLocked === true;

                  return (
                    <tr key={user._id}>
                      <td>
                        <div className="users-user-name">
                          <div className="users-avatar">
                            {getInitials(user.name)}
                          </div>

                          <div>
                            <strong>{user.name}</strong>

                            <small>{user.email}</small>
                          </div>
                        </div>
                      </td>

                      <td>{user.phone || "—"}</td>

                      <td>
                        {protectedUser
                          ? "Super Admin"
                          : user.role?.name || "No Role"}
                      </td>

                      <td>
                        <span
                          className={`users-status ${String(
                            user.status || "inactive"
                          ).toLowerCase()}`}
                        >
                          {temporarilyLocked
                            ? "TEMPORARILY LOCKED"
                            : user.status}
                        </span>
                      </td>

                      <td>{formatDate(user.createdAt)}</td>

                      <td>
                        {protectedUser ? (
                          <span className="users-protected-label">
                            Protected
                          </span>
                        ) : (
                          <div className="users-actions">
                            <button
                              type="button"
                              className="users-edit-btn"
                              onClick={() => openEditModal(user)}
                              title="Edit user"
                            >
                              <FaEdit />
                            </button>

                            {temporarilyLocked ||
                            user.status === "LOCKED" ? (
                              <button
                                type="button"
                                className="users-activate-btn"
                                onClick={() => unlockUser(user)}
                                title="Unlock account"
                              >
                                <FaUnlock />
                              </button>
                            ) : user.status === "ACTIVE" ? (
                              <button
                                type="button"
                                className="users-deactivate-btn"
                                onClick={() =>
                                  updateUserStatus(
                                    user,
                                    "INACTIVE"
                                  )
                                }
                                title="Deactivate user"
                              >
                                <FaLock />
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="users-activate-btn"
                                onClick={() =>
                                  updateUserStatus(
                                    user,
                                    "ACTIVE"
                                  )
                                }
                                title="Activate user"
                              >
                                <FaCheck />
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div
          className="users-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div className="users-modal">
            <div className="users-modal-heading">
              <div>
                <h2>
                  {editingUser ? "Edit User" : "Create User"}
                </h2>

                <p>
                  {editingUser
                    ? "Update user account information and access."
                    : "Create a new employee account."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close modal"
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="users-form-grid">
                <div className="users-form-field">
                  <label htmlFor="user-name">Full Name *</label>

                  <input
                    id="user-name"
                    name="name"
                    type="text"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Enter full name"
                    required
                  />
                </div>

                <div className="users-form-field">
                  <label htmlFor="user-email">Email Address *</label>

                  <input
                    id="user-email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="name@example.com"
                    required
                  />
                </div>

                <div className="users-form-field">
                  <label htmlFor="user-phone">Phone Number</label>

                  <input
                    id="user-phone"
                    name="phone"
                    type="text"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Enter phone number"
                  />
                </div>

                <div className="users-form-field">
                  <label htmlFor="user-role">Assigned Role *</label>

                  <select
                    id="user-role"
                    name="role"
                    value={form.role}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select Role</option>

                    {activeRoles.map((role) => (
                      <option key={role._id} value={role._id}>
                        {role.name}
                      </option>
                    ))}
                  </select>
                </div>

                {!editingUser && (
                  <div className="users-form-field full-width">
                    <label htmlFor="user-password">
                      Initial Password *
                    </label>

                    <input
                      id="user-password"
                      name="password"
                      type="password"
                      value={form.password}
                      onChange={handleChange}
                      placeholder="Enter initial password"
                      minLength={10}
                      required
                    />

                    <small>
                      The user will be required to change this
                      password after their first login.
                    </small>
                  </div>
                )}

                {editingUser && (
                  <div className="users-form-field full-width">
                    <label htmlFor="user-status">
                      Account Status
                    </label>

                    <select
                      id="user-status"
                      name="status"
                      value={form.status}
                      onChange={handleChange}
                    >
                      <option value="ACTIVE">Active</option>
                      <option value="INACTIVE">Inactive</option>
                      <option value="LOCKED">Locked</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="users-modal-footer">
                <button
                  type="button"
                  className="users-cancel-btn"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="users-primary-btn"
                  disabled={saving || activeRoles.length === 0}
                >
                  {saving ? (
                    <>
                      <FaSpinner className="users-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <FaCheck />
                      {editingUser
                        ? "Save Changes"
                        : "Create User"}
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