"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  FaHome,
  FaLayerGroup,
  FaBoxes,
  FaArrowDown,
  FaArrowUp,
  FaHistory,
  FaExchangeAlt,
  FaTruck,
  FaUsers,
  FaProjectDiagram,
  FaChartBar,
  FaCog,
  FaFire,
  FaBroom,
  FaTint,
  FaWater,
  FaWind,
  FaTags,
  FaCubes,
  FaWarehouse,
  FaClipboardList,
  FaUserCog,
  FaUserShield,
} from "react-icons/fa";

const navigationGroups = [
  {
    title: "MAIN",
    items: [
      {
        name: "Dashboard",
        href: "/inventory",
        icon: FaHome,
        resource: "dashboard",
      },
      {
        name: "Category Browse",
        href: "/inventory/category-browse",
        icon: FaLayerGroup,
        resource: "products",
      },
    ],
  },
  {
    title: "PRODUCT MANAGEMENT",
    items: [
      {
        name: "Products",
        href: "/inventory/products",
        icon: FaBoxes,
        resource: "products",
      },
      {
        name: "Categories",
        href: "/inventory/categories",
        icon: FaLayerGroup,
        resource: "categories",
      },
      {
        name: "Brands",
        href: "/inventory/brands",
        icon: FaTags,
        resource: "brands",
      },
      {
        name: "Series",
        href: "/inventory/series",
        icon: FaCubes,
        resource: "series",
      },
      {
        name: "Swimming Pool Pumps",
        href: "/inventory/products/swimming-pool-pumps",
        icon: FaWater,
        resource: "products",
      },
      {
        name: "Swimming Pool Filters",
        href: "/inventory/products/swimming-pool-filters",
        icon: FaBoxes,
        resource: "products",
      },
      {
        name: "Cleaning Accessories",
        href: "/inventory/products/cleaning-accessories",
        icon: FaBroom,
        resource: "products",
      },
      {
        name: "Pool Equipment",
        href: "/inventory/products/pool-equipment",
        icon: FaTint,
        resource: "products",
      },
      {
        name: "Pool Heaters",
        href: "/inventory/products/pool-heaters",
        icon: FaFire,
        resource: "products",
      },
      {
        name: "Steam Units",
        href: "/inventory/products/steam-units",
        icon: FaWind,
        resource: "products",
      },
      {
        name: "Sauna Units",
        href: "/inventory/products/sauna-units",
        icon: FaWind,
        resource: "products",
      },
    ],
  },
  {
    title: "STOCK MANAGEMENT",
    items: [
      {
        name: "Stock Overview",
        href: "/inventory/stock-overview",
        icon: FaWarehouse,
        resource: "stock",
      },
      {
        name: "Warehouses",
        href: "/inventory/warehouses",
        icon: FaWarehouse,
        resource: "stock",
      },
      {
        name: "All Product Stock",
        href: "/inventory/all-stock",
        icon: FaClipboardList,
        resource: "stock",
      },
      {
        name: "Stock In",
        href: "/inventory/stock-in",
        icon: FaArrowDown,
        resource: "transactions",
        action: "create",
      },
      {
        name: "Stock Out",
        href: "/inventory/stock-out",
        icon: FaArrowUp,
        resource: "transactions",
        action: "create",
      },
      {
        name: "Warehouse Transfer",
        href: "/inventory/warehouse-transfer",
        icon: FaExchangeAlt,
        resource: "transactions",
        action: "create",
      },
      {
        name: "Stock History",
        href: "/inventory/stock-history",
        icon: FaHistory,
        resource: "transactions",
      },
      {
        name: "Adjustments",
        href: "/inventory/adjustments",
        icon: FaExchangeAlt,
        resource: "stock",
        action: "edit",
      },
    ],
  },
  {
    title: "CONTACTS & PROJECTS",
    items: [
      {
        name: "Vendors",
        href: "/inventory/vendors",
        icon: FaTruck,
        resource: "vendors",
      },
      {
        name: "Clients",
        href: "/inventory/clients",
        icon: FaUsers,
        resource: "clients",
      },
      {
        name: "Projects",
        href: "/inventory/projects",
        icon: FaProjectDiagram,
        resource: "projects",
      },
    ],
  },
  {
    title: "REPORTS & SETTINGS",
    items: [
      {
        name: "Reports",
        href: "/inventory/reports",
        icon: FaChartBar,
        resource: "reports",
      },
      {
        name: "Settings",
        href: "/inventory/settings",
        icon: FaCog,
        superAdminOnly: true,
      },
    ],
  },
  {
    title: "USER MANAGEMENT",
    items: [
      {
        name: "Users",
        href: "/inventory/users",
        icon: FaUserCog,
        superAdminOnly: true,
      },
      {
        name: "Role Management",
        href: "/inventory/roles",
        icon: FaUserShield,
        superAdminOnly: true,
      },
    ],
  },
];

export default function InventorySidebar() {
  const pathname = usePathname();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadUser() {
      try {
        const response = await fetch("/api/auth/me", {
          cache: "no-store",
        });

        const data = await response.json();

        if (active && response.ok && data.authenticated) {
          setUser(data.user);
        }
      } catch (error) {
        console.error("Sidebar user loading error:", error);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadUser();

    return () => {
      active = false;
    };
  }, []);

  function hasPermission(resource, action = "view") {
    if (!user) return false;

    if (user.isSuperAdmin === true) return true;

    return (user.permissions || []).some((permission) => {
      const resourceMatches =
        permission.resource === "*" ||
        permission.resource === resource;

      const actionMatches =
        permission.actions?.includes("manage") ||
        permission.actions?.includes(action);

      return resourceMatches && actionMatches;
    });
  }

  function isActive(href) {
    if (href === "/inventory") {
      return pathname === "/inventory";
    }

    if (href === "/inventory/products") {
      return pathname === href;
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  }

  if (loading || !user) {
    return (
      <aside className="inventory-sidebar">
        <div className="inventory-sidebar-brand">
          <div className="inventory-brand-icon">
            <FaTint />
          </div>

          <div className="inventory-brand-text">
            <h2>POOL CAPTAIN</h2>
            <span>INVENTORY SYSTEM</span>
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside className="inventory-sidebar">
      <div className="inventory-sidebar-brand">
        <div className="inventory-brand-icon">
          <FaTint />
        </div>

        <div className="inventory-brand-text">
          <h2>POOL CAPTAIN</h2>
          <span>INVENTORY SYSTEM</span>
        </div>
      </div>

      <nav className="inventory-sidebar-navigation">
        {navigationGroups.map((group) => {
          const visibleItems = group.items.filter((item) => {
            if (item.superAdminOnly) {
              return user.isSuperAdmin === true;
            }

            return hasPermission(
              item.resource,
              item.action || "view"
            );
          });

          if (visibleItems.length === 0) return null;

          return (
            <div className="inventory-nav-group" key={group.title}>
              <div className="inventory-nav-heading">
                {group.title}
              </div>

              {visibleItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);

                return (
                  <Link
                    href={item.href}
                    key={item.href}
                    className={`inventory-nav-link ${
                      active ? "active" : ""
                    }`}
                  >
                    <Icon className="inventory-nav-icon" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="inventory-sidebar-footer">
        <span>POOL CAPTAIN</span>
        <small>Inventory Management v1.0</small>
      </div>
    </aside>
  );
}