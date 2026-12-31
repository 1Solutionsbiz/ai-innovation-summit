import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  getRegistrations,
  getRegistrationDetails,
  updateRegistration,
  deleteRegistration,
  exportRegistrations,
  type Registration,
  type EventSlug,
} from "../../services/registrationService";

type RegistrationDetails = Record<string, unknown>;
type FormData = Record<string, string>;

const validEvents: EventSlug[] = [
  "bangalore_2025",
  "bangalore_2026",
  "delhi_2025",
  "delhi_2026",
  "mumbai_2025",
  "upcoming",
  "partners",
];

const eventLabels: Record<EventSlug, string> = {
  bangalore_2025: "Bangalore 2025",
  bangalore_2026: "Bangalore 2026",
  delhi_2025: "Delhi 2025",
  delhi_2026: "Delhi 2026",
  mumbai_2025: "Mumbai 2025",
  upcoming: "Upcoming Event",
  partners: "Partners",
};

const editableFieldsByEvent: Record<EventSlug, string[]> = {
  bangalore_2025: [
    "name",
    "designation",
    "official_email",
    "personal_email",
    "phone_number",
    "mobile_number",
    "industry",
    "dob",
    "employeesize",
    "age_acknowledged",
    "organization",
    "city",
    "state",
    "pincode",
  ],
  bangalore_2026: [
    "name",
    "designation",
    "official_email",
    "personal_email",
    "phone_number",
    "mobile_number",
    "industry",
    "dob",
    "parallel_track",
    "employeesize",
    "age_acknowledged",
    "organization",
    "city",
    "state",
    "pincode",
  ],
  delhi_2025: [
    "name",
    "designation",
    "official_email",
    "personal_email",
    "phone_number",
    "mobile_number",
    "industry",
    "dob",
    "parallel_track",
    "employeesize",
    "age_acknowledged",
    "organization",
    "city",
    "state",
    "pincode",
  ],
  delhi_2026: [
    "name",
    "designation",
    "official_email",
    "personal_email",
    "phone_number",
    "mobile_number",
    "industry",
    "dob",
    "parallel_track",
    "employeesize",
    "age_acknowledged",
    "organization",
    "city",
    "state",
    "pincode",
  ],
  mumbai_2025: [
    "name",
    "designation",
    "company",
    "industry",
    "employee_size",
    "contact_number",
    "official_email",
    "personal_email",
    "city",
    "pincode",
    "terms_accepted",
    "details_disclosure",
  ],
  upcoming: [
    "name",
    "designation",
    "official_email",
    "personal_email",
    "phone_number",
    "mobile_number",
    "industry",
    "dob",
    "parallel_track",
    "employeesize",
    "age_acknowledged",
    "organization",
    "city",
    "state",
    "pincode",
    "terms_accepted",
  ],
  partners: [
    "name",
    "designation",
    "official_email",
    "phone_number",
    "mobile_number",
    "industry",
    "organization",
    "city",
    "state",
    "pincode",
  ],
};

export default function Registrations() {
  const [searchParams] = useSearchParams();

  const eventParam = searchParams.get("event");
  const event: EventSlug =
    eventParam && validEvents.includes(eventParam as EventSlug)
      ? (eventParam as EventSlug)
      : "upcoming";

  const eventLabel = eventLabels[event];

  const [records, setRecords] = useState<Registration[]>([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [totalPages, setTotalPages] = useState(0);
  const [totalRecords, setTotalRecords] = useState(0);
  const [sortBy, setSortBy] = useState("id");
  const [sortOrder, setSortOrder] = useState<"ASC" | "DESC">("DESC");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [selectedRegistration, setSelectedRegistration] =
    useState<RegistrationDetails | null>(null);

  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<FormData>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");

  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteMessage, setDeleteMessage] = useState("");

  const [refreshList, setRefreshList] = useState(0);
  const [exporting, setExporting] = useState(false);

  const editableFields = editableFieldsByEvent[event];

  // Fetch event-wise registrations
  useEffect(() => {
    let active = true;

    const fetchRecords = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await getRegistrations(
          page,
          limit,
          search,
          event,
          sortBy,
          sortOrder,
        );

        if (!active) return;

        setRecords(response.data);
        setTotalPages(response.pagination.total_pages);
        setTotalRecords(response.pagination.total_records);
      } catch (err: any) {
        if (!active) return;

        setError(
          err.response?.data?.message || "Unable to load registrations.",
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchRecords();

    return () => {
      active = false;
    };
  }, [page, limit, search, refreshList, event, sortBy, sortOrder]);

  // Search
  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  // Handle column sorting
  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder((previous) => (previous === "ASC" ? "DESC" : "ASC"));
    } else {
      setSortBy(column);
      setSortOrder("ASC");
    }

    setPage(1);
  };

  // Back to registration list
  const handleBack = () => {
    setSelectedRegistration(null);
    setIsEditing(false);
    setDetailsError("");
    setSaveError("");
    setSaveSuccess("");
    setFormData({});
  };

  // View registration details
  const handleViewDetails = async (id: number) => {
    setSelectedRegistration(null);
    setIsEditing(false);
    setDetailsError("");
    setDetailsLoading(true);
    setSaveError("");
    setSaveSuccess("");

    try {
      const response = await getRegistrationDetails(id, event);

      if (!response.success) {
        throw new Error(response.message || "Unable to load details.");
      }

      setSelectedRegistration(response.data);
    } catch (err: any) {
      setDetailsError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load registration details.",
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  // Prepare edit form
  const handleEdit = () => {
    if (!selectedRegistration) return;

    const initialData: FormData = {};

    editableFields.forEach((field) => {
      const value = selectedRegistration[field];

      initialData[field] =
        value === null || value === undefined ? "" : String(value);
    });

    setFormData(initialData);
    setSaveError("");
    setSaveSuccess("");
    setIsEditing(true);
  };

  // Handle input changes
  const handleInputChange = (field: string, value: string) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // Save registration
  const handleSave = async () => {
    if (!selectedRegistration) return;

    setSaving(true);
    setSaveError("");
    setSaveSuccess("");

    try {
      const payload: Record<string, unknown> = {
        ...formData,
      };

      if ("age_acknowledged" in payload) {
        payload.age_acknowledged = formData.age_acknowledged === "1" ? 1 : 0;
      }

      const id = Number(selectedRegistration.id);

      const response = await updateRegistration(id, payload, event);

      if (!response.success) {
        throw new Error(response.message || "Unable to update registration.");
      }

      const updatedRegistration = {
        ...selectedRegistration,
        ...payload,
      };

      setSelectedRegistration(updatedRegistration);

      setRecords((previous) =>
        previous.map((item) =>
          item.id === id ? ({ ...item, ...payload } as Registration) : item,
        ),
      );

      setIsEditing(false);
      setSaveSuccess("Registration updated successfully.");
      setRefreshList((previous) => previous + 1);
    } catch (err: any) {
      setSaveError(
        err.response?.data?.message ||
          err.message ||
          "Unable to update registration.",
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete registration
  const handleDelete = async (id: number, name: string) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete registration of ${name}? This action cannot be undone.`,
    );

    if (!confirmed) return;

    setDeletingId(id);
    setDeleteMessage("");

    try {
      const response = await deleteRegistration(id, event);

      if (!response.success) {
        throw new Error(response.message || "Unable to delete registration.");
      }

      setDeleteMessage("Registration deleted successfully.");

      if (selectedRegistration && Number(selectedRegistration.id) === id) {
        handleBack();
      }

      if (records.length === 1 && page > 1) {
        setPage((previous) => previous - 1);
      } else {
        setRefreshList((previous) => previous + 1);
      }

      setTotalRecords((previous) => Math.max(0, previous - 1));
    } catch (err: any) {
      setDeleteMessage(
        err.response?.data?.message ||
          err.message ||
          "Unable to delete registration.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  // Export event-wise registrations as CSV
  const handleExportCSV = async () => {
    setExporting(true);
    setDeleteMessage("");

    try {
      const blob = await exportRegistrations(search, event);

      const url = window.URL.createObjectURL(
        new Blob([blob], { type: "text/csv;charset=utf-8;" }),
      );

      const link = document.createElement("a");
      link.href = url;

      const date = new Date().toISOString().slice(0, 10);
      link.download = `${event}_registrations_${date}.csv`;

      document.body.appendChild(link);
      link.click();

      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch {
      setDeleteMessage("Unable to export registrations. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  // Format labels
  const formatLabel = (key: string) => {
    return key
      .replace(/_/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  // Format values
  const formatValue = (value: unknown): string => {
    if (value === null || value === undefined || value === "") {
      return "—";
    }

    if (typeof value === "boolean") {
      return value ? "Yes" : "No";
    }

    if (typeof value === "object") {
      return JSON.stringify(value);
    }

    return String(value);
  };

  // Get phone number from different event table schemas
  const getPhone = (item: Registration) => {
    return (
      item.phone_number || item.contact_number || item.mobile_number || "—"
    );
  };

  // Get organization/company from different event table schemas
  const getOrganization = (item: Registration) => {
    return item.organization || item.company || "—";
  };

  // Details and Edit View
  if (detailsLoading || detailsError || selectedRegistration) {
    return (
      <div className="responsive-padding">
        {detailsLoading && <p>Loading registration details...</p>}

        {detailsError && <p style={{ color: "red" }}>{detailsError}</p>}

        {selectedRegistration && (
          <>
            <div>
              <div className="backregdetails">
                <button onClick={handleBack} style={{ cursor: "pointer" }}>
                  ← Back
                </button>

                <h2>
                  {isEditing ? "Edit Registration" : "Registration Details"}
                </h2>

                <p style={{ color: "#666" }}>Event: {eventLabel}</p>
              </div>

              {!isEditing && (
                <div style={{ display: "flex", gap: "10px" }}>
                  {/* <button
                    onClick={handleEdit}
                    style={{
                      padding: "10px 20px",
                      cursor: "pointer",
                    }}
                  >
                    Edit Registration
                  </button> */}

                  {/* <button
                    onClick={() =>
                      handleDelete(
                        Number(selectedRegistration.id),
                        formatValue(selectedRegistration.name)
                      )
                    }
                    disabled={
                      deletingId === Number(selectedRegistration.id)
                    }
                    style={{
                      padding: "10px 20px",
                      background: "#dc2626",
                      color: "#fff",
                      border: "none",
                      borderRadius: "4px",
                      cursor: "pointer",
                    }}
                  >
                    {deletingId === Number(selectedRegistration.id)
                      ? "Deleting..."
                      : "Delete"}
                  </button> */}
                </div>
              )}
            </div>

            {saveSuccess && <p style={{ color: "green" }}>{saveSuccess}</p>}

            {saveError && <p style={{ color: "red" }}>{saveError}</p>}

            {isEditing ? (
              <>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                    gap: "16px",
                    marginTop: "20px",
                  }}
                >
                  {editableFields
                    .filter((field) =>
                      Object.prototype.hasOwnProperty.call(
                        selectedRegistration,
                        field,
                      ),
                    )
                    .map((field) => (
                      <div key={field}>
                        <label
                          style={{
                            display: "block",
                            marginBottom: "7px",
                            fontWeight: 500,
                          }}
                        >
                          {formatLabel(field)}
                        </label>

                        {[
                          "age_acknowledged",
                          "terms_accepted",
                          "details_disclosure",
                        ].includes(field) ? (
                          <select
                            value={formData[field] || "0"}
                            onChange={(e) =>
                              handleInputChange(field, e.target.value)
                            }
                            style={{
                              width: "100%",
                              padding: "10px",
                            }}
                          >
                            <option value="1">Yes</option>
                            <option value="0">No</option>
                          </select>
                        ) : (
                          <input
                            type={field === "dob" ? "date" : "text"}
                            value={formData[field] || ""}
                            onChange={(e) =>
                              handleInputChange(field, e.target.value)
                            }
                            style={{
                              width: "100%",
                              padding: "10px",
                              boxSizing: "border-box",
                            }}
                          />
                        )}
                      </div>
                    ))}
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: "12px",
                    marginTop: "24px",
                  }}
                >
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    style={{
                      padding: "10px 22px",
                      cursor: saving ? "not-allowed" : "pointer",
                    }}
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>

                  <button
                    onClick={() => {
                      setIsEditing(false);
                      setSaveError("");
                    }}
                    disabled={saving}
                    style={{ padding: "10px 22px" }}
                  >
                    Cancel
                  </button>
                </div>
              </>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                  gap: "16px",
                  marginTop: "20px",
                }}
              >
                {Object.entries(selectedRegistration).map(([key, value]) => (
                  <div
                    key={key}
                    style={{
                      border: "1px solid #ddd",
                      borderRadius: "6px",
                      padding: "14px",
                      background: "#fff",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "12px",
                        color: "#666",
                        marginBottom: "7px",
                      }}
                    >
                      {formatLabel(key)}
                    </div>

                    <div
                      style={{
                        fontSize: "14px",
                        fontWeight: 500,
                        overflowWrap: "anywhere",
                      }}
                    >
                      {formatValue(value)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        <style>{`
          .responsive-padding {
            padding: 24px;
          }
          .backregdetails{
            display: flex;
            justify-content: space-between;
          }

          @media (max-width: 767px) {
            .responsive-padding {
              padding: 10px;
            }
            .backregdetails{
              flex-direction: column;
              align-items: flex-start;
              gap: 10px;
            }
          }
        `}</style>
      </div>
    );
  }

  // Registration Listing

  const tableCellStyle = {
    padding: "15px 12px",
    borderBottom: "1px solid #e5e7eb",
    textAlign: "left" as const,
    verticalAlign: "middle" as const,
    lineHeight: 1.6,
    overflowWrap: "anywhere" as const,
  };

  return (
    <div
      style={{
        width: "100%",
        minWidth: 0,
        minHeight: "100%",
        padding: "24px",
        boxSizing: "border-box",
        background: "#f8fafc",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "14px",
          marginBottom: "22px",
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              fontSize: "24px",
              fontWeight: 700,
              color: "#111827",
            }}
          >
            {eventLabel} Registrations
          </h2>
        </div>

        <div
          style={{
            padding: "11px 16px",
            borderRadius: "8px",
            background: "#eff6ff",
            border: "1px solid #bfdbfe",
            color: "#1d4ed8",
            fontSize: "14px",
            fontWeight: 600,
          }}
        >
          Total Registrations: {totalRecords}
        </div>
      </div>

      {/* Success / Error Message */}
      {deleteMessage && (
        <div
          style={{
            padding: "12px 16px",
            marginBottom: "16px",
            borderRadius: "8px",
            background: deleteMessage.includes("successfully")
              ? "#dcfce7"
              : "#fee2e2",
            color: deleteMessage.includes("successfully")
              ? "#166534"
              : "#991b1b",
            fontSize: "14px",
          }}
        >
          {deleteMessage}
        </div>
      )}

      {/* Search and Actions */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          flexWrap: "wrap",
          padding: "16px",
          marginBottom: "18px",
          background: "#ffffff",
          border: "1px solid #e5e7eb",
          borderRadius: "10px",
        }}
      >
        <input
          type="search"
          placeholder="Search name, email, organization or phone..."
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          style={{
            flex: "1 1 280px",
            minWidth: 0,
            padding: "11px 14px",
            border: "1px solid #d1d5db",
            borderRadius: "7px",
            fontSize: "14px",
            boxSizing: "border-box",
            outline: "none",
          }}
        />

        <select
          value={limit}
          onChange={(e) => {
            setLimit(Number(e.target.value));
            setPage(1);
          }}
          style={{
            padding: "11px 14px",
            border: "1px solid #d1d5db",
            borderRadius: "7px",
            background: "#ffffff",
            fontSize: "14px",
            cursor: "pointer",
          }}
        >
          <option value={10}>10 per page</option>
          <option value={25}>25 per page</option>
          <option value={50}>50 per page</option>
          <option value={100}>100 per page</option>
        </select>

        <button
          onClick={handleExportCSV}
          disabled={exporting}
          style={{
            padding: "11px 20px",
            background: exporting ? "#86efac" : "#16a34a",
            color: "#ffffff",
            border: "none",
            borderRadius: "7px",
            fontSize: "14px",
            fontWeight: 600,
            cursor: exporting ? "not-allowed" : "pointer",
            whiteSpace: "nowrap",
          }}
        >
          {exporting ? "Exporting..." : "↓ Export CSV"}
        </button>
      </div>

      {/* Loading */}
      {loading && (
        <div
          style={{
            padding: "40px 20px",
            textAlign: "center",
            color: "#64748b",
            background: "#ffffff",
            borderRadius: "10px",
          }}
        >
          Loading registrations...
        </div>
      )}

      {/* Error */}
      {error && (
        <div
          style={{
            padding: "16px",
            background: "#fee2e2",
            color: "#991b1b",
            borderRadius: "8px",
          }}
        >
          {error}
        </div>
      )}

      {/* Table */}
      {!loading && !error && (
        <>
          <div
            style={{
              width: "100%",
              overflowX: "auto",
              background: "#ffffff",
              border: "1px solid #e5e7eb",
              borderRadius: "10px",
              boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)",
              WebkitOverflowScrolling: "touch",
            }}
          >
            <table
              style={{
                width: "100%",
                minWidth: "1150px",
                borderCollapse: "collapse",
                tableLayout: "fixed",
                fontSize: "13px",
                color: "#334155",
              }}
            >
              <colgroup>
                <col style={{ width: "65px" }} />
                <col style={{ width: "160px" }} />
                <col style={{ width: "230px" }} />
                <col style={{ width: "135px" }} />
                <col style={{ width: "175px" }} />
                <col style={{ width: "125px" }} />
                <col style={{ width: "110px" }} />
                <col style={{ width: "145px" }} />
                <col style={{ width: "155px" }} />
              </colgroup>

              <thead>
                <tr>
                  {[
                    { label: "ID", key: "id" },
                    { label: "Name", key: "name" },
                    { label: "Email", key: "email" },
                    { label: "Phone", key: "phone" },
                    { label: "Organization / Company", key: "organization" },
                    { label: "Industry", key: "industry" },
                    { label: "City", key: "city" },
                    { label: "Created At", key: "created_at" },
                    { label: "Action", key: null },
                  ].map((heading) => (
                    <th
                      key={heading.label}
                      style={{
                        padding: "15px 12px",
                        background: "#f1f5f9",
                        color: "#334155",
                        fontWeight: 700,
                        fontSize: "12px",
                        textAlign: "left",
                        borderBottom: "1px solid #e2e8f0",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {heading.key ? (
                        <button
                          type="button"
                          onClick={() => handleSort(heading.key!)}
                          title={`Sort by ${heading.label}`}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "7px",
                            padding: 0,
                            border: "none",
                            background: "transparent",
                            color:
                              sortBy === heading.key ? "#2563eb" : "#334155",
                            fontSize: "12px",
                            fontWeight: 700,
                            cursor: "pointer",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {heading.label}

                          <span
                            style={{
                              fontSize: "14px",
                              color:
                                sortBy === heading.key ? "#2563eb" : "#94a3b8",
                            }}
                          >
                            {sortBy === heading.key
                              ? sortOrder === "ASC"
                                ? "↑"
                                : "↓"
                              : "↕"}
                          </span>
                        </button>
                      ) : (
                        heading.label
                      )}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {records.length > 0 ? (
                  records.map((item, index) => (
                    <tr
                      key={item.id}
                      style={{
                        background: index % 2 === 0 ? "#ffffff" : "#f8fafc",
                      }}
                    >
                      <td style={tableCellStyle}>
                        <span style={{ fontWeight: 600 }}>{item.id}</span>
                      </td>

                      <td
                        style={{
                          ...tableCellStyle,
                          fontWeight: 600,
                          color: "#0f172a",
                        }}
                      >
                        {item.name || "—"}
                      </td>

                      <td
                        style={{
                          ...tableCellStyle,
                          overflowWrap: "anywhere",
                        }}
                      >
                        {item.official_email || "—"}
                      </td>

                      <td style={tableCellStyle}>{getPhone(item)}</td>

                      <td
                        style={{
                          ...tableCellStyle,
                          overflowWrap: "anywhere",
                        }}
                      >
                        {getOrganization(item)}
                      </td>

                      <td style={tableCellStyle}>{item.industry || "—"}</td>

                      <td style={tableCellStyle}>{item.city || "—"}</td>

                      <td
                        style={{
                          ...tableCellStyle,
                          overflowWrap: "anywhere",
                        }}
                      >
                        {item.created_at || "—"}
                      </td>

                      <td style={tableCellStyle}>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "7px",
                          }}
                        >
                          <button
                            onClick={() => handleViewDetails(item.id)}
                            style={{
                              padding: "7px 11px",
                              background: "#eff6ff",
                              color: "#1d4ed8",
                              border: "1px solid #bfdbfe",
                              borderRadius: "5px",
                              fontSize: "12px",
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            View
                          </button>

                          {/* <button
                            onClick={() =>
                              handleDelete(
                                item.id,
                                item.name || "this registration"
                              )
                            }
                            disabled={deletingId === item.id}
                            style={{
                              padding: "7px 11px",
                              background: "#fee2e2",
                              color: "#b91c1c",
                              border: "1px solid #fecaca",
                              borderRadius: "5px",
                              fontSize: "12px",
                              fontWeight: 600,
                              cursor:
                                deletingId === item.id
                                  ? "not-allowed"
                                  : "pointer",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {deletingId === item.id
                              ? "Deleting..."
                              : "Delete"}
                          </button> */}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={9}
                      style={{
                        padding: "45px 20px",
                        textAlign: "center",
                        color: "#64748b",
                      }}
                    >
                      No registrations found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
              marginTop: "18px",
              padding: "14px 16px",
              background: "#ffffff",
              border: "1px solid #e5e7eb",
              borderRadius: "9px",
            }}
          >
            <span
              style={{
                color: "#64748b",
                fontSize: "13px",
              }}
            >
              Page {totalPages === 0 ? 0 : page} of {totalPages}
            </span>

            <div style={{ display: "flex", gap: "8px" }}>
              <button
                disabled={page <= 1}
                onClick={() => setPage((previous) => previous - 1)}
                style={{
                  padding: "8px 16px",
                  border: "1px solid #d1d5db",
                  borderRadius: "6px",
                  background: page <= 1 ? "#f1f5f9" : "#ffffff",
                  color: page <= 1 ? "#94a3b8" : "#334155",
                  cursor: page <= 1 ? "not-allowed" : "pointer",
                }}
              >
                ← Previous
              </button>

              <button
                disabled={page >= totalPages || totalPages === 0}
                onClick={() => setPage((previous) => previous + 1)}
                style={{
                  padding: "8px 16px",
                  border: "1px solid #2563eb",
                  borderRadius: "6px",
                  background:
                    page >= totalPages || totalPages === 0
                      ? "#dbeafe"
                      : "#2563eb",
                  color:
                    page >= totalPages || totalPages === 0
                      ? "#64748b"
                      : "#ffffff",
                  cursor:
                    page >= totalPages || totalPages === 0
                      ? "not-allowed"
                      : "pointer",
                }}
              >
                Next →
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
