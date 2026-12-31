
import api from "./api";
import nodeApi from "./nodeApi";

// Registration interface
// Different event tables may have different columns,
// so additional fields are supported through the index signature.
export interface Registration {
  id: number;
  name?: string;
  designation?: string;
  official_email?: string;
  personal_email?: string;
  phone_number?: string;
  mobile_number?: string;
  contact_number?: string;
  organization?: string;
  company?: string;
  industry?: string;
  city?: string;
  state?: string;
  pincode?: string;
  parallel_track?: string;
  created_at?: string;
  updated_at?: string;
  [key: string]: unknown;
}

export interface RegistrationResponse {
  success: boolean;
  data: Registration[];
  pagination: {
    current_page: number;
    per_page: number;
    total_records: number;
    total_pages: number;
  };
}

// Default event
export const DEFAULT_EVENT = "upcoming";

// Event keys used by the frontend
export type EventSlug =
  | "bangalore_2025"
  | "bangalore_2026"
  | "delhi_2025"
  | "delhi_2026"
  | "mumbai_2025"
  | "upcoming"
  | "partners";



// Get registrations
export const getRegistrations = async (
  page = 1,
  limit = 10,
  search = "",
  event: EventSlug = DEFAULT_EVENT,
  sortBy = "id",
  sortOrder: "ASC" | "DESC" = "DESC"
): Promise<RegistrationResponse> => {
  const response = await nodeApi.get("registrations/list", {
    params: {
      page,
      limit,
      search,
      event,
      sort_by: sortBy,
      sort_order: sortOrder,
    },
  });

  return response.data;
};



// Get registration details
export const getRegistrationDetails = async (
  id: number,
  event: EventSlug = DEFAULT_EVENT
) => {
  const response = await nodeApi.get("registrations/details", {
    params: {
      id,
      event,
    },
  });

  return response.data;
};




// Update registration
export const updateRegistration = async (
  id: number,
  data: Record<string, unknown>,
  event: EventSlug = DEFAULT_EVENT
) => {
  const response = await nodeApi.post("registrations/update", {
    id,
    ...data,
    event,
  });

  return response.data;
};





// Delete registration
export const deleteRegistration = async (
  id: number,
  event: EventSlug = DEFAULT_EVENT
) => {
  const response = await nodeApi.post("registrations/delete", {
    id,
    event,
  });

  return response.data;
};


// Export registrations CSV
export const exportRegistrations = async (
  search = "",
  event: EventSlug = DEFAULT_EVENT
) => {
  const response = await nodeApi.get("registrations/export", {
    params: {
      search,
      event,
    },
    responseType: "blob",
  });

  return response.data;
};


// Dashboard statistics
export interface DashboardStats {
  total_registrations: number;
  today_registrations: number;
  monthly_registrations: number;
  total_industries: number;

  industry_wise: {
    industry: string;
    total: number;
  }[];

  event_wise: {
    slug: EventSlug;
    label: string;
    type: "event" | "partner";
    total_registrations: number;
  }[];
}

// Get dashboard statistics
export const getRegistrationStats = async (): Promise<DashboardStats> => {
  const response = await nodeApi.get("registrations/stats");

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to fetch dashboard statistics"
    );
  }

  return response.data.data;
};