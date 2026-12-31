"use client";

import { useState } from "react";

import InventorySidebar from "@/components/inventory/InventorySidebar";
import InventoryHeader from "@/components/inventory/InventoryHeader";

import "@/app/inventory/inventory.css";

export default function InventoryLayoutClient({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="inventory-app">
      <div
        className={`inventory-sidebar-wrapper ${
          sidebarOpen ? "sidebar-open" : ""
        }`}
      >
        <InventorySidebar />
      </div>

      {sidebarOpen && (
        <div
          className="inventory-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <main className="inventory-main">
        <InventoryHeader
          onMenuClick={() => setSidebarOpen(!sidebarOpen)}
        />

        <div className="inventory-content">
          {children}
        </div>
      </main>
    </div>
  );
}