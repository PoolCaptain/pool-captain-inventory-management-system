"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  FaWater,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaShieldAlt,
  FaKey,
  FaCheckCircle,
} from "react-icons/fa";

export default function ChangePasswordPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (e) => {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  const togglePassword = (field) => {
    setShowPasswords((previous) => ({
      ...previous,
      [field]: !previous[field],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (form.newPassword !== form.confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(data.message || "Unable to change password.");
        return;
      }

      setSuccess(
        "Your password has been changed successfully. Redirecting to login..."
      );

      setForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      setTimeout(() => {
        router.replace("/login");
        router.refresh();
      }, 1800);
    } catch (err) {
      console.error("Change password error:", err);
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const passwordFields = [
    {
      name: "currentPassword",
      label: "Temporary / Current Password",
      placeholder: "Enter your current password",
      key: "current",
    },
    {
      name: "newPassword",
      label: "New Password",
      placeholder: "Create a new password",
      key: "new",
    },
    {
      name: "confirmPassword",
      label: "Confirm New Password",
      placeholder: "Enter your new password again",
      key: "confirm",
    },
  ];

  return (
    <main style={styles.page}>
      <div style={styles.backgroundCircleOne} />
      <div style={styles.backgroundCircleTwo} />

      <section style={styles.container}>
        <div style={styles.brand}>
          <div style={styles.logo}>
            <FaWater />
          </div>

          <h1 style={styles.brandTitle}>
            POOL <span style={styles.brandAccent}>CAPTAIN</span>
          </h1>

          <p style={styles.brandSubtitle}>
            INVENTORY MANAGEMENT SYSTEM
          </p>
        </div>

        <div style={styles.card}>
          <div style={styles.headingIcon}>
            <FaShieldAlt />
          </div>

          <h2 style={styles.title}>Secure Your Account</h2>

          <p style={styles.description}>
            You must set a new password before accessing the inventory system.
          </p>

          <div style={styles.notice}>
            <FaKey style={{ flexShrink: 0 }} />
            <span>
              Your administrator provided a temporary password. Replace it
              with your own secure password.
            </span>
          </div>

          <form onSubmit={handleSubmit}>
            {passwordFields.map((field) => (
              <div style={styles.field} key={field.name}>
                <label style={styles.label} htmlFor={field.name}>
                  {field.label}
                </label>

                <div style={styles.inputWrapper}>
                  <FaLock style={styles.inputIcon} />

                  <input
                    id={field.name}
                    type={showPasswords[field.key] ? "text" : "password"}
                    name={field.name}
                    placeholder={field.placeholder}
                    value={form[field.name]}
                    onChange={handleChange}
                    autoComplete={
                      field.key === "current"
                        ? "current-password"
                        : "new-password"
                    }
                    required
                    disabled={loading || Boolean(success)}
                    style={styles.input}
                  />

                  <button
                    type="button"
                    onClick={() => togglePassword(field.key)}
                    style={styles.toggleButton}
                    aria-label={
                      showPasswords[field.key]
                        ? "Hide password"
                        : "Show password"
                    }
                  >
                    {showPasswords[field.key] ? (
                      <FaEyeSlash />
                    ) : (
                      <FaEye />
                    )}
                  </button>
                </div>
              </div>
            ))}

            <div style={styles.passwordRules}>
              <strong>Password requirements</strong>
              <ul>
                <li>At least 10 characters</li>
                <li>At least one uppercase letter</li>
                <li>At least one lowercase letter</li>
                <li>At least one number</li>
                <li>At least one special character</li>
              </ul>
            </div>

            {error && (
              <div style={styles.error}>
                {error}
              </div>
            )}

            {success && (
              <div style={styles.success}>
                <FaCheckCircle />
                <span>{success}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || Boolean(success)}
              style={{
                ...styles.submitButton,
                opacity: loading || success ? 0.7 : 1,
                cursor: loading || success ? "not-allowed" : "pointer",
              }}
            >
              {loading ? "Updating Password..." : "Change Password"}
            </button>
          </form>

          <div style={styles.footer}>
            <FaShieldAlt />
            <span>Your account security is important to us.</span>
          </div>
        </div>

        <p style={styles.copyright}>
          © {new Date().getFullYear()} Pool Captain. All rights reserved.
        </p>
      </section>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #001628, #003b5c, #0077a8)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "35px 16px",
    position: "relative",
    overflow: "hidden",
    fontFamily: "Arial, sans-serif",
  },
  backgroundCircleOne: {
    position: "absolute",
    width: "420px",
    height: "420px",
    borderRadius: "50%",
    border: "1px solid rgba(255,255,255,0.08)",
    top: "-180px",
    right: "-100px",
  },
  backgroundCircleTwo: {
    position: "absolute",
    width: "320px",
    height: "320px",
    borderRadius: "50%",
    border: "1px solid rgba(255,255,255,0.08)",
    bottom: "-140px",
    left: "-100px",
  },
  container: {
    width: "100%",
    maxWidth: "470px",
    position: "relative",
    zIndex: 1,
  },
  brand: {
    textAlign: "center",
    color: "#ffffff",
    marginBottom: "25px",
  },
  logo: {
    width: "58px",
    height: "58px",
    borderRadius: "17px",
    background: "#00b4d8",
    color: "#ffffff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "28px",
    margin: "0 auto 12px",
    boxShadow: "0 8px 25px rgba(0,180,216,0.25)",
  },
  brandTitle: {
    fontSize: "27px",
    fontWeight: 800,
    letterSpacing: "2px",
    margin: 0,
  },
  brandAccent: {
    color: "#00d4f5",
  },
  brandSubtitle: {
    fontSize: "10px",
    letterSpacing: "3px",
    marginTop: "8px",
    opacity: 0.8,
  },
  card: {
    background: "#ffffff",
    borderRadius: "18px",
    padding: "35px 32px",
    boxShadow: "0 25px 70px rgba(0,0,0,0.25)",
  },
  headingIcon: {
    width: "48px",
    height: "48px",
    background: "#e5f8fc",
    color: "#009bbd",
    borderRadius: "14px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "21px",
    margin: "0 auto 15px",
  },
  title: {
    textAlign: "center",
    color: "#102b3d",
    fontSize: "24px",
    margin: "0 0 9px",
  },
  description: {
    textAlign: "center",
    color: "#718096",
    fontSize: "13px",
    lineHeight: 1.6,
    marginBottom: "22px",
  },
  notice: {
    display: "flex",
    gap: "11px",
    alignItems: "flex-start",
    padding: "13px",
    borderRadius: "9px",
    background: "#eaf8fc",
    color: "#12617a",
    fontSize: "12px",
    lineHeight: 1.6,
    marginBottom: "22px",
  },
  field: {
    marginBottom: "17px",
  },
  label: {
    display: "block",
    color: "#263c4b",
    fontWeight: 700,
    fontSize: "12px",
    marginBottom: "8px",
  },
  inputWrapper: {
    display: "flex",
    alignItems: "center",
    border: "1px solid #dce5eb",
    borderRadius: "9px",
    background: "#fbfdfe",
    minHeight: "47px",
    padding: "0 12px",
  },
  inputIcon: {
    color: "#8196a4",
    fontSize: "14px",
    flexShrink: 0,
  },
  input: {
    width: "100%",
    minWidth: 0,
    border: "none",
    outline: "none",
    background: "transparent",
    padding: "12px 10px",
    fontSize: "13px",
    color: "#183344",
  },
  toggleButton: {
    border: "none",
    background: "transparent",
    color: "#718899",
    cursor: "pointer",
    padding: "7px",
    fontSize: "15px",
    flexShrink: 0,
  },
  passwordRules: {
    background: "#f5f8fa",
    borderRadius: "9px",
    padding: "13px 15px",
    color: "#526879",
    fontSize: "12px",
    lineHeight: 1.8,
    marginBottom: "18px",
  },
  error: {
    background: "#fff0f0",
    border: "1px solid #ffd0d0",
    color: "#c62828",
    padding: "11px",
    borderRadius: "8px",
    fontSize: "12px",
    marginBottom: "15px",
  },
  success: {
    display: "flex",
    alignItems: "flex-start",
    gap: "9px",
    background: "#eaf8ef",
    border: "1px solid #c6ead2",
    color: "#237344",
    padding: "11px",
    borderRadius: "8px",
    fontSize: "12px",
    lineHeight: 1.6,
    marginBottom: "15px",
  },
  submitButton: {
    width: "100%",
    border: "none",
    borderRadius: "9px",
    padding: "14px",
    background: "linear-gradient(135deg, #00a9ce, #0077a8)",
    color: "#ffffff",
    fontSize: "14px",
    fontWeight: 700,
    marginTop: "3px",
  },
  footer: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "8px",
    color: "#8a9ba7",
    fontSize: "11px",
    marginTop: "22px",
  },
  copyright: {
    textAlign: "center",
    color: "rgba(255,255,255,0.7)",
    fontSize: "11px",
    marginTop: "22px",
  },
};