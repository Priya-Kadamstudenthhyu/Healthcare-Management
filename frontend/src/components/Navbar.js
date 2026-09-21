import React from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const dashboardLink =
    user?.role === "admin"
      ? "/admin"
      : user?.role === "doctor"
      ? "/doctor"
      : "/patient";

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        <span className="brand-mark">+</span>
        <span>
          PulseCare <small>HMS PLATFORM</small>
        </span>
      </Link>

      <div className="navbar-links">
        {user ? (
          <>
            <Link
              to={dashboardLink}
              style={{
                fontWeight: location.pathname === dashboardLink ? "700" : "500",
                color: location.pathname === dashboardLink ? "var(--teal)" : "inherit"
              }}
            >
              Dashboard
            </Link>
            <Link
              to="/profile"
              style={{
                fontWeight: location.pathname === "/profile" ? "700" : "500",
                color: location.pathname === "/profile" ? "var(--teal)" : "inherit"
              }}
            >
              Profile
            </Link>
            <span
              className="navbar-user"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                background: "rgba(13,139,131,0.08)",
                padding: "4px 10px",
                borderRadius: "20px"
              }}
            >
              <strong style={{ color: "var(--ink)" }}>{user.full_name}</strong>
              <span className="profile-role" style={{ fontSize: "0.6rem" }}>
                {user.role}
              </span>
            </span>
            <button className="btn btn-outline" onClick={handleLogout}>
              Log out
            </button>
          </>
        ) : (
          <>
            <Link to="/login">Sign in</Link>
            <Link className="btn btn-primary" to="/register">
              Get Started
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
