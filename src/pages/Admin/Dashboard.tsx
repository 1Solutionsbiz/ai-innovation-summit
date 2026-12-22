
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  getRegistrationStats,
  type DashboardStats,
  type EventSlug,
} from "../../services/registrationService";

export default function Dashboard() {
  const navigate = useNavigate();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getRegistrationStats();
      setStats(data);
    } catch (err) {
      setError("Unable to load dashboard statistics.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  // Overall statistics cards
  const cards = [
    {
      title: "Total Registrations",
      value: stats?.total_registrations ?? 0,
      color: "#2563eb",
    },
    {
      title: "Today's Registrations",
      value: stats?.today_registrations ?? 0,
      color: "#16a34a",
    },
    {
      title: "This Month",
      value: stats?.monthly_registrations ?? 0,
      color: "#9333ea",
    },
    {
      title: "Total Industries",
      value: stats?.total_industries ?? 0,
      color: "#ea580c",
    },
  ];

  // Event-wise registration data
  const eventCards = [
    {
      slug: "bangalore_2025" as EventSlug,
      title: "Bangalore 2025",
      color: "#2563eb",
    },
    {
      slug: "bangalore_2026" as EventSlug,
      title: "Bangalore 2026",
      color: "#0891b2",
    },
    {
      slug: "delhi_2025" as EventSlug,
      title: "Delhi 2025",
      color: "#16a34a",
    },
    {
      slug: "delhi_2026" as EventSlug,
      title: "Delhi 2026",
      color: "#9333ea",
    },
    {
      slug: "mumbai_2025" as EventSlug,
      title: "Mumbai 2025",
      color: "#ea580c",
    },
    {
      slug: "upcoming" as EventSlug,
      title: "Upcoming Event",
      color: "#db2777",
    },
  ];

  // Partner registration data
  const partnerData = stats?.event_wise?.find(
    (item) => item.type === "partner"
  );

  // Get registration count for an event
  const getEventCount = (slug: EventSlug) => {
    return (
      stats?.event_wise?.find((item) => item.slug === slug)
        ?.total_registrations ?? 0
    );
  };

  // Open event registrations
  const openRegistrations = (event: EventSlug) => {
    navigate(`/admin/registrations?event=${event}`);
  };

  return (
    <div style={{ padding: "24px" }}>
      {/* Dashboard Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "24px",
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: "26px" }}>
            Admin Dashboard
          </h1>

          <p style={{ color: "#666", marginTop: "6px" }}>
            Registration overview and statistics
          </p>
        </div>

        <button
          onClick={fetchStats}
          disabled={loading}
          style={{
            padding: "10px 18px",
            background: "#2563eb",
            color: "#fff",
            border: "none",
            borderRadius: "6px",
            cursor: loading ? "not-allowed" : "pointer",
          }}
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div
          style={{
            padding: "12px",
            background: "#fee2e2",
            color: "#b91c1c",
            borderRadius: "6px",
            marginBottom: "20px",
          }}
        >
          {error}
        </div>
      )}

      {/* Overall Statistics Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "18px",
          marginBottom: "30px",
        }}
      >
        {cards.map((card) => (
          <div
            key={card.title}
            style={{
              background: "#fff",
              padding: "22px",
              borderRadius: "10px",
              border: "1px solid #e5e7eb",
              borderLeft: `5px solid ${card.color}`,
              boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            }}
          >
            <p style={{ color: "#666", margin: "0 0 12px" }}>
              {card.title}
            </p>

            <h2 style={{ fontSize: "30px", margin: 0 }}>
              {loading ? "..." : card.value.toLocaleString("en-IN")}
            </h2>
          </div>
        ))}
      </div>

      {/* Event-wise Registrations */}
      <div style={{ marginBottom: "30px" }}>
        <h2 style={{ marginTop: 0, marginBottom: "18px" }}>
          Event-wise Registrations
        </h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "18px",
          }}
        >
          {eventCards.map((event) => (
            <div
              key={event.slug}
              onClick={() => openRegistrations(event.slug)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  openRegistrations(event.slug);
                }
              }}
              style={{
                background: "#fff",
                padding: "22px",
                borderRadius: "10px",
                border: "1px solid #e5e7eb",
                borderLeft: `5px solid ${event.color}`,
                boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "translateY(-3px)";
                e.currentTarget.style.boxShadow =
                  "0 5px 14px rgba(0,0,0,0.10)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.boxShadow =
                  "0 2px 8px rgba(0,0,0,0.04)";
              }}
            >
              <p
                style={{
                  color: "#666",
                  margin: "0 0 12px",
                  fontSize: "15px",
                }}
              >
                {event.title}
              </p>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <h2 style={{ fontSize: "30px", margin: 0 }}>
                  {loading
                    ? "..."
                    : getEventCount(event.slug).toLocaleString("en-IN")}
                </h2>

                <span
                  style={{
                    color: event.color,
                    fontSize: "13px",
                    fontWeight: 600,
                  }}
                >
                  View →
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Partners Registration - Separate Section */}
      <div style={{ marginBottom: "30px" }}>
        <h2 style={{ marginTop: 0, marginBottom: "18px" }}>
          Partner Registrations
        </h2>

        <div
          onClick={() => openRegistrations("partners")}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              openRegistrations("partners");
            }
          }}
          style={{
            background: "#fff",
            padding: "22px",
            borderRadius: "10px",
            border: "1px solid #e5e7eb",
            borderLeft: "5px solid #ca8a04",
            boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            cursor: "pointer",
            maxWidth: "350px",
            transition: "all 0.2s ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "translateY(-3px)";
            e.currentTarget.style.boxShadow =
              "0 5px 14px rgba(0,0,0,0.10)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "translateY(0)";
            e.currentTarget.style.boxShadow =
              "0 2px 8px rgba(0,0,0,0.04)";
          }}
        >
          <p style={{ color: "#666", margin: "0 0 12px" }}>
            Partners
          </p>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <h2 style={{ fontSize: "30px", margin: 0 }}>
              {loading
                ? "..."
                : (partnerData?.total_registrations ?? 0).toLocaleString(
                    "en-IN"
                  )}
            </h2>

            <span
              style={{
                color: "#ca8a04",
                fontSize: "13px",
                fontWeight: 600,
              }}
            >
              View →
            </span>
          </div>
        </div>
      </div>

      {/* Industry-wise Registrations */}
      <div
        style={{
          background: "#fff",
          padding: "22px",
          borderRadius: "10px",
          border: "1px solid #e5e7eb",
        }}
      >
        <h2 style={{ marginTop: 0, marginBottom: "20px" }}>
          Industry-wise Registrations
        </h2>

        {loading ? (
          <p>Loading industry data...</p>
        ) : stats?.industry_wise.length ? (
          <div style={{ display: "grid", gap: "18px" }}>
            {stats.industry_wise.map((item) => {
              const maxValue = Math.max(
                ...stats.industry_wise.map((industry) => industry.total),
                1
              );

              const percentage = (item.total / maxValue) * 100;

              return (
                <div key={item.industry}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "12px",
                      marginBottom: "7px",
                    }}
                  >
                    <strong>{item.industry}</strong>
                    <span>{item.total.toLocaleString("en-IN")}</span>
                  </div>

                  <div
                    style={{
                      height: "10px",
                      background: "#e5e7eb",
                      borderRadius: "20px",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${percentage}%`,
                        height: "100%",
                        background: "#2563eb",
                        borderRadius: "20px",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p style={{ color: "#666" }}>
            No industry data available.
          </p>
        )}
      </div>
    </div>
  );
}
