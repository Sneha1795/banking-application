export type ApplicationStatus =
  | 'Submitted'
  | 'KYC Pending'
  | 'In Review'
  | 'Approved'
  | 'Rejected';

export interface ApplicationSummary {
  id: string;
  product: string;
  submittedOn: string;
  status: ApplicationStatus | string;
}

export interface NotificationItem {
  id: number;
  message: string;
  time: string;
  read: boolean;
}

export interface DashboardStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}