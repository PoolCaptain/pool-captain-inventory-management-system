"use client";

import { useState } from "react";

import InventorySidebar from "@/components/inventory/InventorySidebar";
import InventoryHeader from "@/components/inventory/InventoryHeader";

import "@/app/inventory/inventory.css";

export default function InventoryLayoutClient({ children, user }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  function handleMenuClick() {
    if (window.matchMedia("(max-width: 900px)").matches) {
      setMobileSidebarOpen((previous) => !previous);
      return;
    }

    if (window.matchMedia("(max-width: 1100px)").matches) {
      setSidebarCollapsed((previous) => !previous);
      return;
    }

    setSidebarCollapsed((previous) => !previous);
  }

  function closeMobileSidebar() {
    setMobileSidebarOpen(false);
  }

  return (
    <div
      className={`inventory-app ${
        sidebarCollapsed ? "sidebar-collapsed" : ""
      } ${mobileSidebarOpen ? "mobile-sidebar-open" : ""}`}
    >
      <div
        className={`inventory-sidebar-wrapper ${
          sidebarCollapsed ? "desktop-sidebar-collapsed" : ""
        } ${mobileSidebarOpen ? "sidebar-open" : ""}`}
      >
        <InventorySidebar
          user={user}
          onNavigate={closeMobileSidebar}
        />
      </div>

      {mobileSidebarOpen && (
        <div
          className="inventory-overlay"
          onClick={closeMobileSidebar}
          aria-hidden="true"
        />
      )}

      <main className="inventory-main">
        <InventoryHeader
          user={user}
          onMenuClick={handleMenuClick}
        />

        <div className="inventory-content">
          {children}
        </div>
      </main>
    </div>
  );
}