"use client";

import { useState } from "react";

export default function BackupTestPage() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function downloadBackup() {
    try {
      setLoading(true);
      setMessage("Generating database backup...");

      const response = await fetch("/api/inventory/backup", {
        method: "POST",
      });

      if (!response.ok) {
        const result = await response.json();

        throw new Error(
          result.error || result.message || "Backup failed."
        );
      }

      const blob = await response.blob();

      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = "pool-captain-backup.zip";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

      setMessage("Backup downloaded successfully!");
    } catch (error) {
      console.error(error);
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ padding: 40 }}>
      <h1>Database Backup Test</h1>

      <p>Generate and download a complete MongoDB backup.</p>

      <button
        onClick={downloadBackup}
        disabled={loading}
        style={{
          padding: "14px 25px",
          background: "#0077b6",
          color: "#fff",
          border: "none",
          borderRadius: 8,
          cursor: loading ? "not-allowed" : "pointer",
        }}
      >
        {loading ? "Generating Backup..." : "Download Database Backup"}
      </button>

      {message && (
        <p style={{ marginTop: 20 }}>
          {message}
        </p>
      )}
    </main>
  );
}