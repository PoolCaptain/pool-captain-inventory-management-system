"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  FaWater,
  FaEnvelope,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaArrowRight,
  FaShieldAlt,
} from "react-icons/fa";

import "./login.css";

export default function LoginPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(data.message || "Unable to login.");
        return;
      }

      if (data.mustChangePassword === true) {
        router.replace("/change-password");
      } else {
        router.replace("/inventory");
      }

      router.refresh();
    } catch (err) {
      console.error("Login error:", err);
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="pc-login-page">
      <div className="pc-login-background">
        <div className="pc-login-circle pc-circle-one" />
        <div className="pc-login-circle pc-circle-two" />
      </div>

      <section className="pc-login-container">
        <div className="pc-login-brand">
          <div className="pc-login-logo">
            <FaWater />
          </div>

          <h1>
            POOL <span>CAPTAIN</span>
          </h1>

          <p>INVENTORY MANAGEMENT SYSTEM</p>
        </div>

        <div className="pc-login-card">
          <div className="pc-login-heading">
            <div className="pc-login-security-icon">
              <FaShieldAlt />
            </div>

            <h2>Welcome Back</h2>

            <p>Sign in to access your inventory dashboard.</p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="pc-login-field">
              <label htmlFor="email">Email Address</label>

              <div className="pc-login-input">
                <FaEnvelope />

                <input
                  id="email"
                  type="email"
                  name="email"
                  placeholder="Enter your email"
                  value={form.email}
                  onChange={handleChange}
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div className="pc-login-field">
              <label htmlFor="password">Password</label>

              <div className="pc-login-input">
                <FaLock />

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={handleChange}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="pc-password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>

            {error && (
              <div className="pc-login-error">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="pc-login-submit"
              disabled={loading}
            >
              {loading ? "Signing In..." : "Sign In"}

              {!loading && <FaArrowRight />}
            </button>
          </form>

          <div className="pc-login-footer">
            <FaShieldAlt />
            <span>Authorized personnel only</span>
          </div>
        </div>

        <div className="pc-login-copyright">
          © {new Date().getFullYear()} Pool Captain. All rights reserved.
        </div>
      </section>
    </main>
  );
}