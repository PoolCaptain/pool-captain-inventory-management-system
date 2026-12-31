"use client";

import { useEffect, useState } from "react";

import {
  FaBuilding,
  FaBoxes,
  FaHashtag,
  FaMoneyBillWave,
  FaShieldAlt,
  FaBell,
  FaDatabase,
  FaSave,
  FaSpinner,
  FaCheckCircle,
  FaExclamationCircle,
  FaCloudUploadAlt,
  FaDownload,
  FaUpload,
  FaGoogleDrive,
  FaHistory,
  FaTrashAlt,
  FaFolderOpen,
  FaCalendarAlt,
  FaServer,
  FaLock,
  FaLaptop,
} from "react-icons/fa";

import "./settings.css";

/* =========================================================
   LOCAL BACKUP DIRECTORY STORAGE
========================================================= */

const DIRECTORY_DB_NAME = "pool-captain-backup";
const DIRECTORY_STORE_NAME = "handles";
const DIRECTORY_HANDLE_KEY = "backupDirectory";

function openDirectoryDatabase() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error("Your browser does not support IndexedDB."));
      return;
    }

    const request = window.indexedDB.open(DIRECTORY_DB_NAME, 1);

    request.onupgradeneeded = () => {
      const database = request.result;

      if (!database.objectStoreNames.contains(DIRECTORY_STORE_NAME)) {
        database.createObjectStore(DIRECTORY_STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error("Unable to open browser storage."));
  });
}

async function saveDirectoryHandle(handle) {
  const database = await openDirectoryDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      DIRECTORY_STORE_NAME,
      "readwrite"
    );

    transaction.objectStore(DIRECTORY_STORE_NAME).put(
      handle,
      DIRECTORY_HANDLE_KEY
    );

    transaction.oncomplete = () => {
      database.close();
      resolve(true);
    };

    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error("Unable to save folder access."));
    };
  });
}

async function getDirectoryHandle() {
  const database = await openDirectoryDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      DIRECTORY_STORE_NAME,
      "readonly"
    );

    const request = transaction
      .objectStore(DIRECTORY_STORE_NAME)
      .get(DIRECTORY_HANDLE_KEY);

    request.onsuccess = () => {
      database.close();
      resolve(request.result || null);
    };

    request.onerror = () => {
      database.close();
      reject(request.error || new Error("Unable to retrieve saved folder."));
    };
  });
}

async function getDirectoryPermission(handle) {
  if (!handle) return "denied";

  try {
    return await handle.queryPermission({ mode: "readwrite" });
  } catch {
    return "denied";
  }
}

/* =========================================================
   SETTINGS CONFIGURATION
========================================================= */

const sections = [
  { id: "company", label: "Company Profile", icon: FaBuilding },
  { id: "inventory", label: "Inventory Settings", icon: FaBoxes },
  { id: "numbering", label: "Transaction Numbering", icon: FaHashtag },
  { id: "finance", label: "Currency & Tax", icon: FaMoneyBillWave },
  { id: "security", label: "Security Settings", icon: FaShieldAlt },
  { id: "notifications", label: "Notifications", icon: FaBell },
  { id: "database", label: "Database Backup & Recovery", icon: FaDatabase },
];

const fieldConfig = {
  company: [
    { key: "companyName", label: "Company Name", type: "text" },
    { key: "legalName", label: "Legal Business Name", type: "text" },
    { key: "email", label: "Company Email", type: "email" },
    { key: "phone", label: "Phone Number", type: "text" },
    { key: "whatsapp", label: "WhatsApp Number", type: "text" },
    { key: "website", label: "Website", type: "text" },
    { key: "address", label: "Business Address", type: "textarea" },
    { key: "city", label: "City", type: "text" },
    { key: "country", label: "Country", type: "text" },
    { key: "taxNumber", label: "Tax Registration Number", type: "text" },
    { key: "logo", label: "Company Logo URL", type: "text" },
  ],

  inventory: [
    { key: "defaultWarehouse", label: "Default Warehouse ID", type: "text" },
    { key: "allowNegativeStock", label: "Allow Negative Stock", type: "boolean" },
    { key: "enableLowStockAlerts", label: "Enable Low Stock Alerts", type: "boolean" },
    { key: "defaultMinimumStock", label: "Default Minimum Stock", type: "number" },
    { key: "allowZeroStockProducts", label: "Allow Zero Stock Products", type: "boolean" },
  ],

  numbering: [
    { key: "stockInPrefix", label: "Stock In Prefix", type: "text" },
    { key: "stockOutPrefix", label: "Stock Out Prefix", type: "text" },
    { key: "adjustmentPrefix", label: "Adjustment Prefix", type: "text" },
    { key: "returnPrefix", label: "Return Prefix", type: "text" },
    { key: "purchasePrefix", label: "Purchase Prefix", type: "text" },
    {
      key: "transactionYearFormat",
      label: "Year Format",
      type: "select",
      options: ["YY", "YYYY"],
    },
    { key: "nextStockInNumber", label: "Next Stock In Number", type: "number" },
    { key: "nextStockOutNumber", label: "Next Stock Out Number", type: "number" },
    { key: "nextAdjustmentNumber", label: "Next Adjustment Number", type: "number" },
    { key: "nextReturnNumber", label: "Next Return Number", type: "number" },
    { key: "nextPurchaseNumber", label: "Next Purchase Number", type: "number" },
    { key: "paddingLength", label: "Number Padding Length", type: "number" },
  ],

  finance: [
    { key: "currency", label: "Currency Code", type: "text" },
    { key: "currencySymbol", label: "Currency Symbol", type: "text" },
    { key: "decimalPlaces", label: "Decimal Places", type: "number" },
    { key: "taxEnabled", label: "Enable Tax", type: "boolean" },
    { key: "defaultTaxRate", label: "Default Tax Rate (%)", type: "number" },
    { key: "pricesIncludeTax", label: "Prices Include Tax", type: "boolean" },
  ],

  security: [
    { key: "minimumPasswordLength", label: "Minimum Password Length", type: "number" },
    { key: "requireUppercase", label: "Require Uppercase", type: "boolean" },
    { key: "requireLowercase", label: "Require Lowercase", type: "boolean" },
    { key: "requireNumber", label: "Require Number", type: "boolean" },
    { key: "requireSpecialCharacter", label: "Require Special Character", type: "boolean" },
    { key: "sessionDurationDays", label: "Session Duration (Days)", type: "number" },
    { key: "maximumLoginAttempts", label: "Maximum Login Attempts", type: "number" },
    { key: "lockoutDurationMinutes", label: "Lockout Duration (Minutes)", type: "number" },
  ],

  notifications: [
    { key: "lowStockNotifications", label: "Low Stock Notifications", type: "boolean" },
    { key: "stockInNotifications", label: "Stock In Notifications", type: "boolean" },
    { key: "stockOutNotifications", label: "Stock Out Notifications", type: "boolean" },
    { key: "emailNotifications", label: "Email Notifications", type: "boolean" },
    { key: "notificationEmail", label: "Notification Email Address", type: "email" },
  ],
};

const sectionDescriptions = {
  company: "Manage your Pool Captain business information and contact details.",
  inventory: "Configure stock control rules and default inventory behaviour.",
  numbering: "Control automatic numbering for inventory transactions.",
  finance: "Set your currency, decimal precision and tax preferences.",
  security: "Configure password policies and login security preferences.",
  notifications: "Manage inventory alerts and notification preferences.",
  database: "Manage database backups, scheduled exports, imports and recovery.",
};

const backupCollections = [
  "Users",
  "Roles",
  "Permissions",
  "Products",
  "Categories",
  "Brands",
  "Series",
  "Warehouses",
  "Inventory Balances",
  "Stock Transactions",
  "Stock Transaction Items",
  "Vendors",
  "Clients",
  "Projects",
];

const panelStyle = {
  background: "#fff",
  border: "1px solid #e5eaf0",
  borderRadius: "12px",
  padding: "22px",
  marginBottom: "20px",
};

const panelTitleStyle = {
  fontSize: "17px",
  fontWeight: 700,
  color: "#102a43",
  margin: "0 0 7px",
};

const descriptionStyle = {
  color: "#718096",
  fontSize: "13px",
  lineHeight: 1.6,
  margin: "0 0 20px",
};

const gridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
  gap: "16px",
};

const inputStyle = {
  width: "100%",
  minHeight: "42px",
  padding: "9px 12px",
  border: "1px solid #dce3eb",
  borderRadius: "7px",
  background: "#fff",
  color: "#263746",
  fontSize: "13px",
  marginTop: "7px",
};

const labelStyle = {
  display: "block",
  color: "#475569",
  fontSize: "12px",
  fontWeight: 600,
};

const buttonStyle = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
  padding: "11px 16px",
  border: "none",
  borderRadius: "7px",
  background: "#0077a8",
  color: "#fff",
  fontSize: "13px",
  fontWeight: 600,
  cursor: "pointer",
};

const defaultBackupConfig = {
  enabled: false,
  frequency: "daily",
  backupTime: "23:00",
  timezone: "Asia/Karachi",
  weeklyDay: "Monday",
  monthlyDate: "1",
  retention: "30",
  serverStorage: true,
  googleDriveStorage: false,
  localComputer: false,
  localFolderName: "",
  driveFolder: "",
  googleDriveConnected: false,
  googleDriveAccount: "",
  lastBackupAt: null,
  nextBackupAt: null,
  lastBackupStatus: "never",
};

function normalizeSettings(data) {
  const result = { ...data };

  if (
    result.inventory?.defaultWarehouse &&
    typeof result.inventory.defaultWarehouse === "object"
  ) {
    result.inventory = {
      ...result.inventory,
      defaultWarehouse: result.inventory.defaultWarehouse._id || "",
    };
  }

  return result;
}

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleString("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Karachi",
  });
}

/* =========================================================
   DATABASE MANAGEMENT
========================================================= */

function DatabaseManagementSection() {
  const [backupConfig, setBackupConfig] = useState(defaultBackupConfig);

  const [loadingBackupSettings, setLoadingBackupSettings] = useState(true);
  const [savingBackupSettings, setSavingBackupSettings] = useState(false);
  const [creatingBackup, setCreatingBackup] = useState(false);
  const [selectingFolder, setSelectingFolder] = useState(false);

  const [directoryHandle, setDirectoryHandle] = useState(null);
  const [directoryPermission, setDirectoryPermission] = useState("denied");

  const [selectedCollection, setSelectedCollection] = useState("");
  const [resetMode, setResetMode] = useState("individual");
  const [googleDriveLink, setGoogleDriveLink] = useState("");

  const [operationMessage, setOperationMessage] = useState(null);

  useEffect(() => {
    loadBackupSettings();
    restoreSavedDirectory();
  }, []);

  async function restoreSavedDirectory() {
    try {
      const handle = await getDirectoryHandle();

      if (!handle) return;

      setDirectoryHandle(handle);

      const permission = await getDirectoryPermission(handle);
      setDirectoryPermission(permission);
    } catch (error) {
      console.error("LOCAL BACKUP FOLDER RESTORE ERROR:", error);
    }
  }

  async function loadBackupSettings() {
    try {
      setLoadingBackupSettings(true);
      setOperationMessage(null);

      const response = await fetch("/api/inventory/backup-settings", {
        method: "GET",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load backup settings.");
      }

      const saved = data.settings || {};

      setBackupConfig({
        enabled: saved.enabled ?? false,
        frequency: saved.frequency || "daily",
        backupTime: saved.backupTime || "23:00",
        timezone: saved.timezone || "Asia/Karachi",
        weeklyDay: saved.weeklyDay || "Monday",
        monthlyDate: String(saved.monthlyDate || 1),
        retention: String(saved.retention || 30),

        serverStorage: saved.destinations?.serverStorage ?? true,
        googleDriveStorage: saved.destinations?.googleDriveStorage ?? false,
        localComputer: saved.destinations?.localComputer ?? false,

        localFolderName: saved.localComputer?.folderName || "",

        driveFolder: saved.googleDrive?.folderId || "",
        googleDriveConnected: saved.googleDrive?.connected ?? false,
        googleDriveAccount: saved.googleDrive?.accountEmail || "",

        lastBackupAt: saved.lastBackupAt || null,
        nextBackupAt: saved.nextBackupAt || null,
        lastBackupStatus: saved.lastBackupStatus || "never",
      });
    } catch (error) {
      setOperationMessage({
        type: "error",
        text: error.message,
      });
    } finally {
      setLoadingBackupSettings(false);
    }
  }

  function updateBackupConfig(key, value) {
    setBackupConfig((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  async function saveBackupSettings() {
    try {
      setSavingBackupSettings(true);
      setOperationMessage(null);

      const payload = {
        enabled: backupConfig.enabled,
        frequency: backupConfig.frequency,
        backupTime: backupConfig.backupTime,
        timezone: backupConfig.timezone,
        weeklyDay: backupConfig.weeklyDay,
        monthlyDate: Number(backupConfig.monthlyDate),
        retention: Number(backupConfig.retention),

        destinations: {
          serverStorage: backupConfig.serverStorage,
          googleDriveStorage: backupConfig.googleDriveStorage,
          localComputer: backupConfig.localComputer,
        },

        localComputer: {
          folderName: backupConfig.localFolderName,
        },

        googleDrive: {
          folderId: backupConfig.driveFolder,
        },
      };

      const response = await fetch("/api/inventory/backup-settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save backup settings.");
      }

      const saved = data.settings || {};

      setBackupConfig((previous) => ({
        ...previous,
        enabled: saved.enabled ?? previous.enabled,
        frequency: saved.frequency || previous.frequency,
        backupTime: saved.backupTime || previous.backupTime,
        timezone: saved.timezone || previous.timezone,
        weeklyDay: saved.weeklyDay || previous.weeklyDay,
        monthlyDate: String(saved.monthlyDate || previous.monthlyDate),
        retention: String(saved.retention || previous.retention),

        serverStorage:
          saved.destinations?.serverStorage ?? previous.serverStorage,

        googleDriveStorage:
          saved.destinations?.googleDriveStorage ?? previous.googleDriveStorage,

        localComputer:
          saved.destinations?.localComputer ?? previous.localComputer,

        localFolderName:
          saved.localComputer?.folderName ?? previous.localFolderName,

        driveFolder: saved.googleDrive?.folderId ?? previous.driveFolder,

        googleDriveConnected:
          saved.googleDrive?.connected ?? previous.googleDriveConnected,

        googleDriveAccount:
          saved.googleDrive?.accountEmail ?? previous.googleDriveAccount,

        lastBackupAt: saved.lastBackupAt || null,
        nextBackupAt: saved.nextBackupAt || null,
        lastBackupStatus: saved.lastBackupStatus || "never",
      }));

      setOperationMessage({
        type: "success",
        text: "Backup schedule and settings saved successfully.",
      });
    } catch (error) {
      setOperationMessage({
        type: "error",
        text: error.message,
      });
    } finally {
      setSavingBackupSettings(false);
    }
  }

  /* =======================================================
     SELECT LOCAL COMPUTER FOLDER
  ======================================================= */

  async function selectLocalFolder() {
    try {
      setSelectingFolder(true);
      setOperationMessage(null);

      if (!window.showDirectoryPicker) {
        throw new Error(
          "Folder selection is not supported by this browser. Please use Google Chrome or Microsoft Edge."
        );
      }

      const handle = await window.showDirectoryPicker({
        mode: "readwrite",
      });

      const permission = await handle.requestPermission({
        mode: "readwrite",
      });

      if (permission !== "granted") {
        throw new Error("Write permission was not granted for this folder.");
      }

      await saveDirectoryHandle(handle);

      setDirectoryHandle(handle);
      setDirectoryPermission("granted");

      updateBackupConfig("localFolderName", handle.name);
      updateBackupConfig("localComputer", true);

      setOperationMessage({
        type: "success",
        text: `Folder "${handle.name}" selected. Save your backup settings to store this destination.`,
      });
    } catch (error) {
      if (error.name === "AbortError") {
        setOperationMessage({
          type: "info",
          text: "Folder selection cancelled.",
        });
      } else {
        setOperationMessage({
          type: "error",
          text: error.message || "Unable to select local folder.",
        });
      }
    } finally {
      setSelectingFolder(false);
    }
  }

  /* =======================================================
     CREATE BACKUP RESPONSE
  ======================================================= */

  async function generateBackupBlob() {
    const response = await fetch("/api/inventory/backup", {
      method: "POST",
    });

    if (!response.ok) {
      let errorMessage = "Unable to generate database backup.";

      try {
        const data = await response.json();
        errorMessage = data.error || data.message || errorMessage;
      } catch {
        // Response was not JSON.
      }

      throw new Error(errorMessage);
    }

    const blob = await response.blob();

    if (!blob.size) {
      throw new Error("The generated backup file is empty.");
    }

    const contentDisposition = response.headers.get("Content-Disposition");

    const filenameMatch = contentDisposition?.match(
      /filename="?([^"]+)"?/i
    );

    const filename =
      filenameMatch?.[1] || "pool-captain-backup.zip";

    return { blob, filename };
  }

  /* =======================================================
     NORMAL BACKUP DOWNLOAD
  ======================================================= */

  async function createBackup() {
    try {
      setCreatingBackup(true);

      setOperationMessage({
        type: "info",
        text: "Generating your complete MongoDB backup. Please wait...",
      });

      const { blob, filename } = await generateBackupBlob();

      const downloadUrl = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = filename;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        window.URL.revokeObjectURL(downloadUrl);
      }, 1000);

      await loadBackupSettings();

      setOperationMessage({
        type: "success",
        text: `Backup generated and downloaded successfully. File size: ${(blob.size / 1024 / 1024).toFixed(2)} MB.`,
      });
    } catch (error) {
      console.error("BACKUP DOWNLOAD ERROR:", error);

      setOperationMessage({
        type: "error",
        text: error.message,
      });
    } finally {
      setCreatingBackup(false);
    }
  }

  /* =======================================================
     EXPORT BACKUP TO SELECTED LOCAL FOLDER
  ======================================================= */

  async function exportToLocalFolder() {
    try {
      setCreatingBackup(true);
      setOperationMessage({
        type: "info",
        text: "Checking folder permission...",
      });

      let handle = directoryHandle;

      if (!handle) {
        handle = await getDirectoryHandle();
      }

      if (!handle) {
        throw new Error("Please select a local backup folder first.");
      }

      let permission = await getDirectoryPermission(handle);

      if (permission !== "granted") {
        permission = await handle.requestPermission({
          mode: "readwrite",
        });
      }

      if (permission !== "granted") {
        throw new Error(
          "Folder write permission is required. Please select the folder again."
        );
      }

      setDirectoryHandle(handle);
      setDirectoryPermission("granted");

      setOperationMessage({
        type: "info",
        text: "Generating database backup...",
      });

      const { blob, filename } = await generateBackupBlob();

      setOperationMessage({
        type: "info",
        text: "Writing backup ZIP file into your selected folder...",
      });

      const fileHandle = await handle.getFileHandle(filename, {
        create: true,
      });

      const writable = await fileHandle.createWritable();

      try {
        await writable.write(blob);
        await writable.close();
      } catch (writeError) {
        try {
          await writable.abort();
        } catch {
          // Ignore abort errors.
        }

        throw writeError;
      }

      const savedFile = await fileHandle.getFile();

      if (!savedFile.size || savedFile.size !== blob.size) {
        throw new Error(
          "Backup file verification failed. The saved file size does not match."
        );
      }

      setOperationMessage({
        type: "success",
        text: `Backup successfully saved and verified in "${handle.name}". File: ${filename} (${(savedFile.size / 1024 / 1024).toFixed(2)} MB).`,
      });

      await loadBackupSettings();
    } catch (error) {
      console.error("LOCAL BACKUP EXPORT ERROR:", error);

      setOperationMessage({
        type: "error",
        text: error.message || "Unable to export backup to local folder.",
      });
    } finally {
      setCreatingBackup(false);
    }
  }

  function showComingSoon(feature) {
    setOperationMessage({
      type: "info",
      text: `${feature} will be implemented in the next database management steps.`,
    });
  }

  function renderSelect(label, value, onChange, options) {
    return (
      <label style={labelStyle}>
        {label}

        <select
          style={inputStyle}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    );
  }

  function renderCheckbox(label, checked, onChange) {
    return (
      <label
        style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          fontSize: "13px",
          color: "#475569",
          cursor: "pointer",
        }}
      >
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />

        {label}
      </label>
    );
  }

  const storageStatus = backupConfig.googleDriveConnected
    ? "Google Drive connected"
    : backupConfig.localComputer && backupConfig.localFolderName
      ? `Local folder: ${backupConfig.localFolderName}`
      : backupConfig.serverStorage
        ? "Server storage selected"
        : "Not configured";

  if (loadingBackupSettings) {
    return (
      <div style={panelStyle}>
        <div
          style={{
            padding: "35px",
            textAlign: "center",
            color: "#718096",
          }}
        >
          <FaSpinner className="settings-spinner" size={22} />
          <p>Loading database backup settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* BACKUP OVERVIEW */}

      <div style={panelStyle}>
        <h3 style={panelTitleStyle}>Database Backup Overview</h3>

        <p style={descriptionStyle}>
          Monitor your database protection and manage backup operations.
        </p>

        <div style={gridStyle}>
          {[
            {
              label: "Last Successful Backup",
              value:
                backupConfig.lastBackupStatus === "success"
                  ? formatDate(backupConfig.lastBackupAt)
                  : "No successful backup",
              icon: FaHistory,
            },
            {
              label: "Next Scheduled Backup",
              value: backupConfig.enabled
                ? backupConfig.nextBackupAt
                  ? formatDate(backupConfig.nextBackupAt)
                  : "Schedule saved - scheduler pending"
                : "Automatic backups disabled",
              icon: FaCalendarAlt,
            },
            {
              label: "Backup Frequency",
              value: backupConfig.frequency.toUpperCase(),
              icon: FaDatabase,
            },
            {
              label: "Storage Status",
              value: storageStatus,
              icon: FaServer,
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                style={{
                  padding: "17px",
                  background: "#f7fafc",
                  border: "1px solid #e8edf2",
                  borderRadius: "9px",
                }}
              >
                <Icon style={{ color: "#0077a8", fontSize: "19px" }} />

                <p
                  style={{
                    color: "#718096",
                    fontSize: "12px",
                    margin: "12px 0 5px",
                  }}
                >
                  {item.label}
                </p>

                <strong style={{ color: "#102a43", fontSize: "13px" }}>
                  {item.value}
                </strong>
              </div>
            );
          })}
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "10px",
            marginTop: "20px",
          }}
        >
          <button
            style={{
              ...buttonStyle,
              opacity: creatingBackup ? 0.65 : 1,
            }}
            onClick={createBackup}
            disabled={creatingBackup}
          >
            {creatingBackup ? (
              <FaSpinner className="settings-spinner" />
            ) : (
              <FaDatabase />
            )}

            {creatingBackup ? "Generating Backup..." : "Create Backup Now"}
          </button>

          <button
            style={{
              ...buttonStyle,
              background: "#edf5f9",
              color: "#0077a8",
              opacity: creatingBackup ? 0.65 : 1,
            }}
            onClick={createBackup}
            disabled={creatingBackup}
          >
            <FaDownload />
            Download Latest Backup
          </button>
        </div>
      </div>

      {/* BACKUP SCHEDULE */}

      <div style={panelStyle}>
        <h3 style={panelTitleStyle}>
          <FaCalendarAlt style={{ marginRight: "9px", color: "#0077a8" }} />
          Automatic Backup Schedule
        </h3>

        <p style={descriptionStyle}>
          Configure the automatic backup schedule. Your settings are saved
          permanently in MongoDB.
        </p>

        <div style={{ marginBottom: "20px" }}>
          {renderCheckbox(
            "Enable automatic backups",
            backupConfig.enabled,
            (value) => updateBackupConfig("enabled", value)
          )}
        </div>

        <div style={gridStyle}>
          {renderSelect(
            "Backup Frequency",
            backupConfig.frequency,
            (value) => updateBackupConfig("frequency", value),
            [
              { value: "daily", label: "Daily" },
              { value: "weekly", label: "Weekly" },
              { value: "monthly", label: "Monthly" },
            ]
          )}

          <label style={labelStyle}>
            Backup Time

            <input
              style={inputStyle}
              type="time"
              value={backupConfig.backupTime}
              onChange={(event) =>
                updateBackupConfig("backupTime", event.target.value)
              }
            />
          </label>

          {backupConfig.frequency === "weekly" &&
            renderSelect(
              "Backup Day",
              backupConfig.weeklyDay,
              (value) => updateBackupConfig("weeklyDay", value),
              [
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday",
                "Saturday",
                "Sunday",
              ].map((day) => ({
                value: day,
                label: day,
              }))
            )}

          {backupConfig.frequency === "monthly" &&
            renderSelect(
              "Backup Date",
              backupConfig.monthlyDate,
              (value) => updateBackupConfig("monthlyDate", value),
              Array.from({ length: 28 }, (_, index) => ({
                value: String(index + 1),
                label: `Day ${index + 1}`,
              }))
            )}

          {renderSelect(
            "Backup Retention",
            backupConfig.retention,
            (value) => updateBackupConfig("retention", value),
            [
              { value: "7", label: "Keep last 7 backups" },
              { value: "15", label: "Keep last 15 backups" },
              { value: "30", label: "Keep last 30 backups" },
              { value: "90", label: "Keep last 90 backups" },
            ]
          )}
        </div>

        {/* DESTINATIONS */}

        <div
          style={{
            background: "#f7fafc",
            padding: "16px",
            borderRadius: "8px",
            marginTop: "20px",
          }}
        >
          <h4 style={{ margin: "0 0 13px", fontSize: "13px", color: "#334155" }}>
            Backup Destinations
          </h4>

          <div style={{ display: "grid", gap: "13px" }}>
            {renderCheckbox(
              "Persistent server storage",
              backupConfig.serverStorage,
              (value) => updateBackupConfig("serverStorage", value)
            )}

            {renderCheckbox(
              "Google Drive",
              backupConfig.googleDriveStorage,
              (value) => updateBackupConfig("googleDriveStorage", value)
            )}

            {renderCheckbox(
              "Local Computer",
              backupConfig.localComputer,
              (value) => updateBackupConfig("localComputer", value)
            )}
          </div>

          <p
            style={{
              margin: "14px 0 0",
              fontSize: "11px",
              color: "#718096",
              lineHeight: 1.6,
            }}
          >
            Persistent server storage requires a configured external storage
            provider. Vercel's temporary filesystem is not permanent backup
            storage.
          </p>
        </div>

        {/* LOCAL COMPUTER FOLDER */}

        <div
          style={{
            marginTop: "18px",
            padding: "18px",
            border: "1px solid #dbe7ef",
            borderRadius: "9px",
            background: "#fbfdff",
          }}
        >
          <h4
            style={{
              margin: "0 0 8px",
              fontSize: "14px",
              color: "#102a43",
            }}
          >
            <FaLaptop style={{ marginRight: "8px", color: "#0077a8" }} />
            Local Computer Backup Folder
          </h4>

          <p style={descriptionStyle}>
            Select a folder on this computer where you want to save database
            backup ZIP files.
          </p>

          <div
            style={{
              padding: "13px",
              borderRadius: "7px",
              background: "#f1f5f9",
              marginBottom: "13px",
              fontSize: "12px",
              color: "#475569",
              wordBreak: "break-word",
            }}
          >
            <strong>Selected folder:</strong>{" "}
            {backupConfig.localFolderName || "No folder selected"}

            <div style={{ marginTop: "6px" }}>
              <strong>Browser permission:</strong>{" "}
              {directoryPermission === "granted"
                ? "Granted"
                : directoryHandle
                  ? "Permission required"
                  : "Not available"}
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
            <button
              type="button"
              style={{
                ...buttonStyle,
                opacity: selectingFolder ? 0.65 : 1,
              }}
              onClick={selectLocalFolder}
              disabled={selectingFolder}
            >
              {selectingFolder ? (
                <FaSpinner className="settings-spinner" />
              ) : (
                <FaFolderOpen />
              )}

              {selectingFolder ? "Selecting..." : "Browse Folder"}
            </button>

            <button
              type="button"
              style={{
                ...buttonStyle,
                background: "#15803d",
                opacity:
                  creatingBackup || !backupConfig.localFolderName ? 0.65 : 1,
              }}
              onClick={exportToLocalFolder}
              disabled={creatingBackup || !backupConfig.localFolderName}
            >
              {creatingBackup ? (
                <FaSpinner className="settings-spinner" />
              ) : (
                <FaDownload />
              )}

              {creatingBackup ? "Exporting..." : "Test Export to Folder"}
            </button>
          </div>

          <div
            style={{
              marginTop: "15px",
              padding: "12px",
              borderRadius: "7px",
              background: "#fff7ed",
              color: "#9a3412",
              fontSize: "11px",
              lineHeight: 1.7,
            }}
          >
            <strong>Important:</strong> Local folder exports are performed by
            your browser. The browser must remain open and have folder
            permission when an export is performed. A server-side scheduled
            backup cannot directly write to your computer while the browser
            is closed. We will address automatic local exports separately.
          </div>
        </div>

        <button
          style={{
            ...buttonStyle,
            marginTop: "18px",
            opacity: savingBackupSettings ? 0.65 : 1,
          }}
          onClick={saveBackupSettings}
          disabled={savingBackupSettings}
        >
          {savingBackupSettings ? (
            <FaSpinner className="settings-spinner" />
          ) : (
            <FaSave />
          )}

          {savingBackupSettings ? "Saving..." : "Save Backup Schedule"}
        </button>
      </div>

      {/* GOOGLE DRIVE */}

      <div style={panelStyle}>
        <h3 style={panelTitleStyle}>
          <FaGoogleDrive style={{ marginRight: "9px", color: "#0077a8" }} />
          Google Drive Integration
        </h3>

        <p style={descriptionStyle}>
          Connect a Google account to store scheduled backups and import
          existing backups.
        </p>

        <div
          style={{
            padding: "17px",
            background: "#f7fafc",
            border: "1px solid #e8edf2",
            borderRadius: "8px",
            marginBottom: "18px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <FaGoogleDrive style={{ fontSize: "27px", color: "#4285f4" }} />

            <div>
              <strong style={{ fontSize: "14px", color: "#334155" }}>
                Google Drive
              </strong>

              <p
                style={{
                  margin: "4px 0 0",
                  fontSize: "12px",
                  color: backupConfig.googleDriveConnected ? "#15803d" : "#718096",
                }}
              >
                {backupConfig.googleDriveConnected
                  ? `Connected${backupConfig.googleDriveAccount ? `: ${backupConfig.googleDriveAccount}` : ""}`
                  : "Not connected"}
              </p>
            </div>
          </div>

          <button
            style={{ ...buttonStyle, marginTop: "16px" }}
            onClick={() => showComingSoon("Google Drive connection")}
          >
            <FaGoogleDrive />
            Connect Google Drive
          </button>
        </div>

        <label style={labelStyle}>
          Google Drive Backup Folder ID

          <input
            style={inputStyle}
            type="text"
            placeholder="Google Drive folder ID"
            value={backupConfig.driveFolder}
            onChange={(event) =>
              updateBackupConfig("driveFolder", event.target.value)
            }
          />
        </label>

        <p style={{ color: "#718096", fontSize: "11px", marginTop: "8px" }}>
          Google Drive OAuth integration and folder browsing will be implemented
          separately.
        </p>

        <button
          style={{
            ...buttonStyle,
            marginTop: "14px",
            background: "#edf5f9",
            color: "#0077a8",
          }}
          onClick={() => showComingSoon("Google Drive folder selection")}
        >
          <FaFolderOpen />
          Select Drive Folder
        </button>
      </div>

      {/* IMPORT AND EXPORT */}

      <div style={panelStyle}>
        <h3 style={panelTitleStyle}>Import & Export Database</h3>

        <p style={descriptionStyle}>
          Export your complete database or restore data from an existing backup.
        </p>

        <div style={gridStyle}>
          <div
            style={{
              border: "1px solid #e5eaf0",
              borderRadius: "9px",
              padding: "18px",
            }}
          >
            <FaDownload style={{ fontSize: "24px", color: "#0077a8" }} />

            <h4 style={{ color: "#334155", fontSize: "14px" }}>
              Export Database
            </h4>

            <p style={descriptionStyle}>
              Create and download a complete database backup as a ZIP file.
            </p>

            <button
              style={{
                ...buttonStyle,
                opacity: creatingBackup ? 0.65 : 1,
              }}
              onClick={createBackup}
              disabled={creatingBackup}
            >
              {creatingBackup ? (
                <FaSpinner className="settings-spinner" />
              ) : (
                <FaCloudUploadAlt />
              )}

              {creatingBackup ? "Exporting..." : "Export Backup"}
            </button>
          </div>

          <div
            style={{
              border: "1px solid #e5eaf0",
              borderRadius: "9px",
              padding: "18px",
            }}
          >
            <FaUpload style={{ fontSize: "24px", color: "#0077a8" }} />

            <h4 style={{ color: "#334155", fontSize: "14px" }}>
              Import from Computer
            </h4>

            <p style={descriptionStyle}>
              Select a previously downloaded Pool Captain backup ZIP file.
            </p>

            <button
              style={buttonStyle}
              onClick={() => showComingSoon("Import from computer")}
            >
              <FaUpload />
              Select Backup File
            </button>
          </div>
        </div>

        <div style={{ marginTop: "22px" }}>
          <label style={labelStyle}>
            Import from Google Drive Link

            <input
              style={inputStyle}
              type="url"
              placeholder="Paste Google Drive backup link"
              value={googleDriveLink}
              onChange={(event) => setGoogleDriveLink(event.target.value)}
            />
          </label>

          <button
            style={{ ...buttonStyle, marginTop: "12px" }}
            onClick={() => showComingSoon("Google Drive backup import")}
          >
            <FaGoogleDrive />
            Import from Google Drive
          </button>
        </div>
      </div>

      {/* DATABASE RESET */}

      <div style={{ ...panelStyle, border: "1px solid #f2cccc" }}>
        <h3 style={{ ...panelTitleStyle, color: "#b42318" }}>
          <FaTrashAlt style={{ marginRight: "9px" }} />
          Database Reset
        </h3>

        <p style={descriptionStyle}>
          Reset selected database collections or clear all selected operational
          data. This operation permanently deletes documents.
        </p>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            padding: "15px",
            background: "#fff7ed",
            border: "1px solid #fed7aa",
            borderRadius: "8px",
            marginBottom: "20px",
          }}
        >
          <FaLock style={{ color: "#c2410c", fontSize: "21px" }} />

          <div>
            <strong style={{ fontSize: "13px", color: "#9a3412" }}>
              Two-Hour Reset Cooldown
            </strong>

            <p style={{ fontSize: "12px", color: "#9a3412", margin: "4px 0 0" }}>
              A reset operation will require a two-hour waiting period before
              another reset is permitted.
            </p>
          </div>
        </div>

        <div style={gridStyle}>
          {renderSelect("Reset Mode", resetMode, setResetMode, [
            { value: "individual", label: "Individual Collection" },
            { value: "all", label: "Reset All Collections" },
          ])}

          {resetMode === "individual" &&
            renderSelect(
              "Select Collection",
              selectedCollection,
              setSelectedCollection,
              [
                { value: "", label: "Choose a collection" },
                ...backupCollections.map((collection) => ({
                  value: collection,
                  label: collection,
                })),
              ]
            )}
        </div>

        <div style={{ marginTop: "20px" }}>
          <button
            style={{ ...buttonStyle, background: "#b42318" }}
            onClick={() => showComingSoon("Database reset")}
          >
            <FaTrashAlt />
            {resetMode === "all"
              ? "Reset All Collections"
              : "Reset Selected Collection"}
          </button>
        </div>

        <p style={{ color: "#b42318", fontSize: "12px", marginTop: "13px" }}>
          Warning: Reset operations are permanent. A safety backup will be
          required before the actual reset is allowed.
        </p>
      </div>

      {/* BACKUP HISTORY */}

      <div style={panelStyle}>
        <h3 style={panelTitleStyle}>
          <FaHistory style={{ marginRight: "9px", color: "#0077a8" }} />
          Backup & Recovery History
        </h3>

        <p style={descriptionStyle}>
          Review previous backups, imports, restores and database reset operations.
        </p>

        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "12px",
              minWidth: "600px",
            }}
          >
            <thead>
              <tr style={{ background: "#f7fafc", textAlign: "left" }}>
                {["Operation", "Date & Time", "User", "Collections", "Status"].map(
                  (heading) => (
                    <th
                      key={heading}
                      style={{
                        padding: "13px",
                        borderBottom: "1px solid #e5eaf0",
                        color: "#475569",
                      }}
                    >
                      {heading}
                    </th>
                  )
                )}
              </tr>
            </thead>

            <tbody>
              <tr>
                <td
                  colSpan={5}
                  style={{
                    textAlign: "center",
                    padding: "28px",
                    color: "#94a3b8",
                  }}
                >
                  <FaHistory style={{ fontSize: "22px", marginBottom: "8px" }} />
                  <br />
                  History display will be connected in the next step.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* OPERATION MESSAGE */}

      {operationMessage && (
        <div
          style={{
            padding: "13px 16px",
            marginTop: "15px",
            borderRadius: "8px",
            background:
              operationMessage.type === "success"
                ? "#ecfdf3"
                : operationMessage.type === "error"
                  ? "#fef2f2"
                  : "#eff6ff",
            color:
              operationMessage.type === "success"
                ? "#15803d"
                : operationMessage.type === "error"
                  ? "#b42318"
                  : "#1d4ed8",
            fontSize: "13px",
            display: "flex",
            alignItems: "center",
            gap: "9px",
          }}
        >
          {operationMessage.type === "success" ? (
            <FaCheckCircle />
          ) : (
            <FaExclamationCircle />
          )}

          {operationMessage.text}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   MAIN SETTINGS PAGE
========================================================= */

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState("company");
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    try {
      setLoading(true);

      const response = await fetch("/api/inventory/settings", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load settings.");
      }

      setSettings(normalizeSettings(data.settings));
    } catch (error) {
      setMessage({
        type: "error",
        text: error.message,
      });
    } finally {
      setLoading(false);
    }
  }

  function updateField(section, key, value) {
    setSettings((previous) => ({
      ...previous,
      [section]: {
        ...previous[section],
        [key]: value,
      },
    }));
  }

  async function saveSettings() {
    try {
      setSaving(true);
      setMessage(null);

      const response = await fetch("/api/inventory/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          [activeSection]: settings[activeSection],
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save settings.");
      }

      setSettings(normalizeSettings(data.settings));

      setMessage({
        type: "success",
        text: "Settings saved successfully.",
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

  function renderField(section, field) {
    const value = settings[section]?.[field.key];

    if (field.type === "boolean") {
      return (
        <label className="settings-toggle" key={field.key}>
          <span>{field.label}</span>

          <input
            type="checkbox"
            checked={Boolean(value)}
            onChange={(event) =>
              updateField(section, field.key, event.target.checked)
            }
          />

          <span className="settings-toggle-slider" />
        </label>
      );
    }

    return (
      <div className="settings-field" key={field.key}>
        <label>{field.label}</label>

        {field.type === "textarea" ? (
          <textarea
            value={value ?? ""}
            onChange={(event) =>
              updateField(section, field.key, event.target.value)
            }
            rows={3}
          />
        ) : field.type === "select" ? (
          <select
            value={value ?? ""}
            onChange={(event) =>
              updateField(section, field.key, event.target.value)
            }
          >
            {field.options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        ) : (
          <input
            type={field.type}
            value={value ?? ""}
            onChange={(event) =>
              updateField(
                section,
                field.key,
                field.type === "number"
                  ? event.target.value === ""
                    ? ""
                    : Number(event.target.value)
                  : event.target.value
              )
            }
          />
        )}
      </div>
    );
  }

  const active = sections.find((section) => section.id === activeSection);
  const ActiveIcon = active?.icon;

  if (loading) {
    return (
      <div className="settings-loading">
        <FaSpinner className="settings-spinner" />
        <p>Loading Pool Captain Settings...</p>
      </div>
    );
  }

  return (
    <div className="settings-page">
      <div className="settings-heading">
        <div>
          <span className="settings-eyebrow">SYSTEM CONFIGURATION</span>
          <h1>Settings</h1>
          <p>Manage your Pool Captain inventory management system.</p>
        </div>

        <div className="settings-admin-badge">
          <FaShieldAlt />
          Super Admin Only
        </div>
      </div>

      <div className="settings-layout">
        <aside className="settings-navigation">
          <div className="settings-nav-title">SETTINGS MENU</div>

          {sections.map((section) => {
            const Icon = section.icon;

            return (
              <button
                key={section.id}
                className={`settings-nav-item ${
                  activeSection === section.id ? "active" : ""
                }`}
                onClick={() => {
                  setActiveSection(section.id);
                  setMessage(null);
                }}
              >
                <Icon />
                <span>{section.label}</span>
              </button>
            );
          })}
        </aside>

        <main className="settings-main">
          {activeSection === "database" ? (
            <>
              <div className="settings-card">
                <div className="settings-card-header">
                  <div className="settings-card-icon">
                    <FaDatabase />
                  </div>

                  <div>
                    <h2>Database Backup & Recovery</h2>
                    <p>{sectionDescriptions.database}</p>
                  </div>
                </div>

                <DatabaseManagementSection />
              </div>

              <div className="settings-footer-note">
                <FaShieldAlt />
                Database management is restricted to the Pool Captain Super Admin.
              </div>
            </>
          ) : (
            <>
              <div className="settings-card">
                <div className="settings-card-header">
                  <div className="settings-card-icon">
                    {ActiveIcon && <ActiveIcon />}
                  </div>

                  <div>
                    <h2>{active?.label}</h2>
                    <p>{sectionDescriptions[activeSection]}</p>
                  </div>
                </div>

                {message && (
                  <div className={`settings-message ${message.type}`}>
                    {message.type === "success" ? (
                      <FaCheckCircle />
                    ) : (
                      <FaExclamationCircle />
                    )}

                    {message.text}
                  </div>
                )}

                <div className="settings-fields">
                  {fieldConfig[activeSection]?.map((field) =>
                    renderField(activeSection, field)
                  )}
                </div>

                <div className="settings-card-footer">
                  <button
                    className="settings-save-button"
                    onClick={saveSettings}
                    disabled={saving}
                  >
                    {saving ? (
                      <FaSpinner className="settings-spinner" />
                    ) : (
                      <FaSave />
                    )}

                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </div>

              <div className="settings-footer-note">
                <FaShieldAlt />
                These settings can only be modified by the Pool Captain Super Admin.
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}