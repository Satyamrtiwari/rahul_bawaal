export type ComplaintStatus = "Pending" | "In Progress" | "Resolved";

export interface BilingualOption {
  code: string;
  label_en: string;
  label_mr: string;
}

export interface StatusOption {
  value: ComplaintStatus;
  label_en: string;
  label_mr: string;
  color: string;
}

export interface MetaResponse {
  portal_title_mr: string;
  portal_title_en: string;
  wards: BilingualOption[];
  categories: BilingualOption[];
  statuses: StatusOption[];
  max_upload_size_mb: number;
}

export interface StatusHistoryItem {
  status: ComplaintStatus;
  status_label_mr: string;
  note: string | null;
  changed_by: string;
  changed_at: string;
}

export interface ComplaintPublicCreatedResponse {
  ticket_id: string;
  full_name: string;
  ward_label_en: string;
  ward_label_mr: string;
  exact_address: string | null;
  category_label_en: string;
  category_label_mr: string;
  status: ComplaintStatus;
  status_label_mr: string;
  photo_url: string | null;
  created_at: string;
  message_en: string;
  message_mr: string;
}

export interface ComplaintPublicTrackResponse {
  ticket_id: string;
  full_name: string;
  ward_label_en: string;
  ward_label_mr: string;
  exact_address: string | null;
  category_label_en: string;
  category_label_mr: string;
  description: string;
  status: ComplaintStatus;
  status_label_mr: string;
  admin_remark: string | null;
  photo_url: string | null;
  created_at: string;
  updated_at: string;
  history: StatusHistoryItem[];
}

export interface ComplaintAdminItem {
  id: number;
  ticket_id: string;
  full_name: string;
  mobile_number: string;
  ward_code: string;
  ward_label_en: string;
  ward_label_mr: string;
  exact_address: string | null;
  category_code: string;
  category_label_en: string;
  category_label_mr: string;
  description: string;
  photo_url: string | null;
  status: ComplaintStatus;
  status_label_mr: string;
  admin_remark: string | null;
  created_at: string;
  updated_at: string;
}

export interface ComplaintAdminDetail extends ComplaintAdminItem {
  history: StatusHistoryItem[];
}

export interface ComplaintListResponse {
  items: ComplaintAdminItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AdminUserInfo {
  username: string;
  full_name: string;
  role: string;
}

export interface AdminLoginResponse {
  access_token: string;
  token_type: string;
  expires_in_minutes: number;
  admin: AdminUserInfo;
}

export interface AdminStatsResponse {
  total: number;
  pending: number;
  in_progress: number;
  resolved: number;
  by_category: Record<string, number>;
  by_ward: Record<string, number>;
}
