"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  FaBars,
  FaSearch,
  FaBell,
  FaUserCircle,
  FaSignOutAlt,
} from "react-icons/fa";

export default function InventoryHeader({ onMenuClick }) {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    async function loadUser() {
      try {
        const response = await fetch("/api/auth/me", {
          cache: "no-store",
        });

        const data = await response.json();

        if (response.ok && data.authenticated) {
          setUser(data.user);
        }
      } catch (error) {
        console.error("Header user loading error:", error);
      }
    }

    loadUser();
  }, []);

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Unable to log out.");
      }

      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);
      alert("Logout failed. Please try again.");
      setLoggingOut(false);
    }
  }

  const userName = user?.name || "Loading...";
  const userRole = user?.isSuperAdmin
    ? "Super Admin"
    : user?.role || "User";

  return (
    <header className="inventory-header">
      <div className="inventory-header-left">
        <button
          type="button"
          className="inventory-menu-button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
        >
          <FaBars />
        </button>

        <div className="inventory-header-title">
          <h1>Inventory Management</h1>
          <span>Pool Captain Business Management System</span>
        </div>
      </div>

      <div className="inventory-header-right">
        <div className="inventory-header-search">
          <FaSearch />
          <input
            type="text"
            placeholder="Search inventory..."
            aria-label="Search inventory"
          />
        </div>

        <button
          type="button"
          className="inventory-header-icon"
          aria-label="Notifications"
        >
          <FaBell />
        </button>

        <div className="inventory-header-profile">
          <FaUserCircle />

          <div>
            <strong>{userName}</strong>
            <span>{userRole}</span>
          </div>
        </div>

        <button
          type="button"
          className="inventory-header-icon"
          onClick={handleLogout}
          disabled={loggingOut}
          aria-label="Logout"
          title="Logout"
        >
          <FaSignOutAlt />
        </button>
      </div>
    </header>
  );
}