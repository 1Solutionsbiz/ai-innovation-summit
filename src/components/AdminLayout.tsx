
import { useState } from "react";
import {
  Link,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { logoutAdmin } from "../services/authService";

const eventLinks = [
  {
    label: "Upcoming Event",
    slug: "upcoming",
  },
  {
    label: "Delhi 2026",
    slug: "delhi_2026",
  },
  {
    label: "Bangalore 2026",
    slug: "bangalore_2026",
  },
  {
    label: "Delhi 2025",
    slug: "delhi_2025",
  },
  {
    label: "Bangalore 2025",
    slug: "bangalore_2025",
  },
  {
    label: "Mumbai 2025",
    slug: "mumbai_2025",
  },
];

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const selectedEvent = new URLSearchParams(location.search).get("event");

  const isDashboard = location.pathname === "/admin/dashboard";

  const isEventActive = (slug: string) => {
    return (
      location.pathname === "/admin/registrations" &&
      selectedEvent === slug
    );
  };

  const isPartnersActive = isEventActive("partners");

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      setLogoutError("");

      await logoutAdmin();

      navigate("/admin/login", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);
      setLogoutError("Unable to logout. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  };

  const sidebarLinkStyle = (active: boolean) => ({
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "11px 14px",
    borderRadius: "7px",
    textDecoration: "none",
    fontSize: "14px",
    fontWeight: active ? 600 : 500,
    color: active ? "#ffffff" : "#cbd5e1",
    background: active ? "#2563eb" : "transparent",
    transition: "all 0.2s ease",
  });

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f8fafc",
      }}
    >
      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={closeMobileMenu}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col transition-transform duration-300 lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{
          background: "#111827",
          height: "100dvh",
        }}
      >
        {/* Logo / Brand */}
        <div
          style={{
            padding: "23px 20px",
            borderBottom: "1px solid #374151",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <h2
              style={{
                color: "#ffffff",
                fontSize: "18px",
                fontWeight: 700,
                margin: 0,
              }}
            >
              AI Innovation
            </h2>

            <p
              style={{
                color: "#9ca3af",
                fontSize: "12px",
                margin: "5px 0 0",
              }}
            >
              Summit Admin Panel
            </p>
          </div>

          <button
            onClick={closeMobileMenu}
            className="lg:hidden"
            aria-label="Close sidebar"
            style={{
              background: "transparent",
              color: "#ffffff",
              border: "none",
              fontSize: "24px",
              cursor: "pointer",
            }}
          >
            ×
          </button>
        </div>

        {/* Navigation */}
        <nav
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "18px 14px",
          }}
        >
          <p
            style={{
              color: "#6b7280",
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "1px",
              padding: "0 10px",
              marginBottom: "10px",
            }}
          >
            MAIN MENU
          </p>

          {/* Dashboard */}
          <Link
            to="/admin/dashboard"
            onClick={closeMobileMenu}
            style={sidebarLinkStyle(isDashboard)}
          >
            <span>▦</span>
            <span>Dashboard</span>
          </Link>

          {/* Events */}
          <p
            style={{
              color: "#6b7280",
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "1px",
              padding: "0 10px",
              margin: "27px 0 10px",
            }}
          >
            EVENTS
          </p>

          <div style={{ display: "grid", gap: "5px" }}>
            {eventLinks.map((event) => {
              const active = isEventActive(event.slug);

              return (
                <Link
                  key={event.slug}
                  to={`/admin/registrations?event=${event.slug}`}
                  onClick={closeMobileMenu}
                  style={sidebarLinkStyle(active)}
                >
                  <span
                    style={{
                      fontSize: "16px",
                      color: active ? "#ffffff" : "#9ca3af",
                    }}
                  >
                    ◈
                  </span>

                  <span>{event.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Partners */}
          <p
            style={{
              color: "#6b7280",
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "1px",
              padding: "0 10px",
              margin: "27px 0 10px",
            }}
          >
            PARTNERS
          </p>

          <Link
            to="/admin/registrations?event=partners"
            onClick={closeMobileMenu}
            style={sidebarLinkStyle(isPartnersActive)}
          >
            <span>♙</span>
            <span>Partners</span>
          </Link>
        </nav>

        {/* Logout */}
        <div
          style={{
            padding: "16px 14px",
            borderTop: "1px solid #374151",
          }}
        >
          {logoutError && (
            <p
              style={{
                color: "#fca5a5",
                fontSize: "12px",
                margin: "0 0 10px",
              }}
            >
              {logoutError}
            </p>
          )}

          <button
            onClick={handleLogout}
            disabled={loggingOut}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              width: "100%",
              padding: "12px 14px",
              borderRadius: "7px",
              border: "1px solid #374151",
              background: "transparent",
              color: "#fca5a5",
              fontSize: "14px",
              fontWeight: 600,
              cursor: loggingOut ? "not-allowed" : "pointer",
              opacity: loggingOut ? 0.6 : 1,
            }}
          >
            <span>↪</span>
            <span>{loggingOut ? "Logging out..." : "Logout"}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:ml-64">
        {/* Top Header */}
        <header
          style={{
            height: "66px",
            background: "#ffffff",
            borderBottom: "1px solid #e5e7eb",
            display: "flex",
            alignItems: "center",
            gap: "15px",
            padding: "0 22px",
            position: "sticky",
            top: 0,
            zIndex: 30,
          }}
        >
          {/* Mobile Hamburger */}
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden"
            aria-label="Open sidebar"
            style={{
              border: "none",
              background: "transparent",
              fontSize: "25px",
              cursor: "pointer",
              color: "#111827",
              padding: 0,
            }}
          >
            ☰
          </button>

          <div>
            <h3
              style={{
                fontSize: "16px",
                fontWeight: 600,
                color: "#111827",
                margin: 0,
              }}
            >
              Admin Panel
            </h3>

            <p
              style={{
                fontSize: "12px",
                color: "#6b7280",
                margin: "3px 0 0",
              }}
            >
              AI Innovation Summit
            </p>
          </div>
        </header>

        {/* Page Content */}
        <main style={{ minHeight: "calc(100vh - 66px)" }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
