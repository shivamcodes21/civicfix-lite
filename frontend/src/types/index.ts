export type UserRole = "citizen" | "admin";

export type ComplaintCategory =
  | "Road/Pothole"
  | "Garbage/Sanitation"
  | "Streetlight"
  | "Water Leakage"
  | "Drainage"
  | "Other";

export type ComplaintStatus = "Pending" | "In Progress" | "Resolved" | "Rejected";

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at?: string;
}

export interface ComplaintUpdate {
  id: number;
  complaint_id: number;
  previous_status?: string | null;
  new_status: ComplaintStatus;
  admin_remarks?: string | null;
  updated_at: string;
}

export interface Complaint {
  id: number;
  complaint_number: string;
  user_id: number;
  citizen_name?: string | null;
  citizen_email?: string | null;
  title: string;
  description: string;
  category: ComplaintCategory;
  photo_path?: string | null;
  latitude: number;
  longitude: number;
  location_name: string;
  status: ComplaintStatus;
  latest_remarks?: string | null;
  created_at: string;
  updated_at: string;
  updates?: ComplaintUpdate[];
}

export interface AppNotification {
  id: number;
  user_id: number;
  complaint_id?: number | null;
  complaint_number?: string | null;
  complaint_title?: string | null;
  complaint_status?: string | null;
  message: string;
  read_status: boolean;
  created_at: string;
}

export interface DashboardStats {
  total_complaints: number;
  pending_complaints: number;
  in_progress_complaints: number;
  resolved_complaints: number;
  rejected_complaints: number;
  resolution_percentage: number;
  status_distribution: Array<{ status: ComplaintStatus; count: number }>;
  recent_complaints: Complaint[];
  recent_updates: Array<
    ComplaintUpdate & {
      complaint_number?: string | null;
      complaint_title?: string | null;
    }
  >;
}

export interface CategoryStat {
  category: ComplaintCategory;
  count: number;
}

export interface MonthlyStat {
  month: string;
  month_key: string;
  total: number;
  resolved: number;
  pending: number;
  in_progress: number;
  rejected: number;
}

export const CATEGORIES: ComplaintCategory[] = [
  "Road/Pothole",
  "Garbage/Sanitation",
  "Streetlight",
  "Water Leakage",
  "Drainage",
  "Other",
];

export const STATUSES: ComplaintStatus[] = [
  "Pending",
  "In Progress",
  "Resolved",
  "Rejected",
];
