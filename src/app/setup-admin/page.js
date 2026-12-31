"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  FaUserShield,
  FaUser,
  FaEnvelope,
  FaPhone,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaCheckCircle,
} from "react-icons/fa";

import "./setup-admin.css";

export default function SetupAdminPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    setupKey: "",
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/setup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          setupKey: form.setupKey,
          name: form.name,
          email: form.email,
          phone: form.phone,
          password: form.password,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(data.message || "Unable to create administrator.");
        return;
      }

      setSuccess(
        "Super Admin account created successfully. Redirecting to login..."
      );

      setForm({
        setupKey: "",
        name: "",
        email: "",
        phone: "",
        password: "",
        confirmPassword: "",
      });

      setTimeout(() => {
        router.replace("/login");
      }, 2500);
    } catch (error) {
      console.error("Admin setup error:", error);
      setError("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="pc-setup-page">
      <section className="pc-setup-container">
        <div className="pc-setup-brand">
          <div className="pc-setup-logo">
            <FaUserShield />
          </div>

          <h1>
            POOL <span>CAPTAIN</span>
          </h1>

          <p>INITIAL ADMINISTRATOR SETUP</p>
        </div>

        <div className="pc-setup-card">
          <div className="pc-setup-heading">
            <h2>Create Super Admin</h2>
            <p>
              Register the first administrator for your inventory
              management system.
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="pc-setup-field">
              <label>Setup Security Key</label>
              <div className="pc-setup-input">
                <FaLock />
                <input
                  type="password"
                  name="setupKey"
                  placeholder="Enter your setup security key"
                  value={form.setupKey}
                  onChange={handleChange}
                  required
                  autoComplete="off"
                />
              </div>
            </div>

            <div className="pc-setup-field">
              <label>Administrator Name</label>
              <div className="pc-setup-input">
                <FaUser />
                <input
                  type="text"
                  name="name"
                  placeholder="Full name"
                  value={form.name}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="pc-setup-field">
              <label>Email Address</label>
              <div className="pc-setup-input">
                <FaEnvelope />
                <input
                  type="email"
                  name="email"
                  placeholder="admin@example.com"
                  value={form.email}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="pc-setup-field">
              <label>Phone Number</label>
              <div className="pc-setup-input">
                <FaPhone />
                <input
                  type="tel"
                  name="phone"
                  placeholder="Phone number"
                  value={form.phone}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="pc-setup-field">
              <label>Password</label>
              <div className="pc-setup-input">
                <FaLock />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Create a strong password"
                  value={form.password}
                  onChange={handleChange}
                  minLength={10}
                  maxLength={72}
                  required
                  autoComplete="new-password"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>

            <div className="pc-setup-field">
              <label>Confirm Password</label>
              <div className="pc-setup-input">
                <FaLock />
                <input
                  type={showPassword ? "text" : "password"}
                  name="confirmPassword"
                  placeholder="Confirm your password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  minLength={10}
                  maxLength={72}
                  required
                  autoComplete="new-password"
                />
              </div>
            </div>

            <div className="pc-setup-password-info">
              <FaCheckCircle />
              Minimum 10 characters, uppercase, lowercase, number and
              special character.
            </div>

            {error && (
              <div className="pc-setup-error">{error}</div>
            )}

            {success && (
              <div className="pc-setup-success">{success}</div>
            )}

            <button
              type="submit"
              className="pc-setup-submit"
              disabled={loading || !!success}
            >
              {loading ? "Creating Administrator..." : "Create Super Admin"}
            </button>
          </form>

          <div className="pc-setup-security">
            <FaUserShield />
            <span>Restricted initial administrator registration</span>
          </div>
        </div>

        <div className="pc-setup-copyright">
          © {new Date().getFullYear()} Pool Captain. All rights reserved.
        </div>
      </section>
    </main>
  );
}