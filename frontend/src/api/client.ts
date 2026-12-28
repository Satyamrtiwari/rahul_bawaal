import type {
  AdminLoginResponse,
  AdminStatsResponse,
  AdminUserInfo,
  ComplaintAdminDetail,
  ComplaintListResponse,
  ComplaintPublicCreatedResponse,
  ComplaintPublicTrackResponse,
  ComplaintStatus,
  MetaResponse,
} from "../types/portal";

const PROD_API_FALLBACK = "https://aaple-rahul-saheb-api.onrender.com";

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD ? PROD_API_FALLBACK : "")
).replace(/\/+$/, "");

export function resolveAssetUrl(path: string | null): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
}

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const data = await response.json();
    if (typeof data?.detail === "string") {
      return data.detail;
    }
    if (Array.isArray(data?.detail) && data.detail.length > 0) {
      return data.detail.map((item: { msg?: string }) => item.msg || "Invalid input").join(", ");
    }
  } catch {
    // Fallback below
  }
  return `Request failed (${response.status})`;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, init);
  if (!response.ok) {
    const message = await parseErrorMessage(response);
    throw new ApiError(message, response.status);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return response.json() as Promise<T>;
}

function authHeader(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}` };
}

export const api = {
  getMeta(): Promise<MetaResponse> {
    return request<MetaResponse>("/api/v1/meta");
  },

  submitComplaint(formData: FormData): Promise<ComplaintPublicCreatedResponse> {
    return request<ComplaintPublicCreatedResponse>("/api/v1/complaints", {
      method: "POST",
      body: formData,
    });
  },

  trackComplaint(ticketId: string): Promise<ComplaintPublicTrackResponse> {
    const cleaned = encodeURIComponent(ticketId.trim().replace(/^#/, ""));
    return request<ComplaintPublicTrackResponse>(`/api/v1/complaints/${cleaned}`);
  },

  adminLogin(username: string, password: string): Promise<AdminLoginResponse> {
    return request<AdminLoginResponse>("/api/v1/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
  },

  adminMe(token: string): Promise<AdminUserInfo> {
    return request<AdminUserInfo>("/api/v1/admin/me", {
      headers: authHeader(token),
    });
  },

  getAdminStats(token: string): Promise<AdminStatsResponse> {
    return request<AdminStatsResponse>("/api/v1/admin/stats", {
      headers: authHeader(token),
    });
  },

  listAdminComplaints(
    token: string,
    params: {
      status?: string;
      ward_code?: string;
      category_code?: string;
      search?: string;
      page?: number;
      page_size?: number;
    }
  ): Promise<ComplaintListResponse> {
    const qs = new URLSearchParams();
    if (params.status) qs.set("status", params.status);
    if (params.ward_code) qs.set("ward_code", params.ward_code);
    if (params.category_code) qs.set("category_code", params.category_code);
    if (params.search) qs.set("search", params.search);
    qs.set("page", String(params.page ?? 1));
    qs.set("page_size", String(params.page_size ?? 20));
    return request<ComplaintListResponse>(`/api/v1/admin/complaints?${qs.toString()}`, {
      headers: authHeader(token),
    });
  },

  getAdminComplaintDetail(token: string, id: number): Promise<ComplaintAdminDetail> {
    return request<ComplaintAdminDetail>(`/api/v1/admin/complaints/${id}`, {
      headers: authHeader(token),
    });
  },

  updateComplaintStatus(
    token: string,
    id: number,
    status: ComplaintStatus,
    admin_remark: string
  ): Promise<ComplaintAdminDetail> {
    return request<ComplaintAdminDetail>(`/api/v1/admin/complaints/${id}/status`, {
      method: "PATCH",
      headers: {
        ...authHeader(token),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status, admin_remark }),
    });
  },

  deleteComplaint(token: string, id: number): Promise<void> {
    return request<void>(`/api/v1/admin/complaints/${id}`, {
      method: "DELETE",
      headers: authHeader(token),
    });
  },

  async downloadCsv(
    token: string,
    params: { status?: string; ward_code?: string; category_code?: string; search?: string }
  ): Promise<void> {
    const qs = new URLSearchParams();
    if (params.status) qs.set("status", params.status);
    if (params.ward_code) qs.set("ward_code", params.ward_code);
    if (params.category_code) qs.set("category_code", params.category_code);
    if (params.search) qs.set("search", params.search);
    const response = await fetch(`/api/v1/admin/export/csv?${qs.toString()}`, {
      headers: authHeader(token),
    });
    if (!response.ok) {
      throw new ApiError(await parseErrorMessage(response), response.status);
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "aaple_rahul_saheb_complaints.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  },
};
