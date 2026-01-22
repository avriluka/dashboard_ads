export interface AdAccount {
  id: string; // e.g., "act_123456"
  name: string;
  currency: string;
  timezone_name: string;
}

export interface InsightRow {
  date: string; // YYYY-MM-DD
  account_id: string;
  campaign_id?: string;
  campaign_name?: string;
  adset_id?: string;
  adset_name?: string;
  ad_id?: string;
  ad_name?: string;
  impressions: number;
  spend: number;
  clicks: number;
  reach: number;
  actions: number; // Total conversions
  cpc: number;
  cpm: number;
  ctr: number;
}

export enum ReportingLevel {
  CAMPAIGN = 'campaign',
  ADSET = 'adset',
  AD = 'ad'
}

export interface SyncStatus {
  account_id: string;
  last_synced_at: string | null; // ISO string
  status: 'IDLE' | 'IN_PROGRESS' | 'SUCCESS' | 'ERROR';
  error_message?: string;
}

export enum LoadingState {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
}

// For AI Service compatibility
export interface Campaign {
  id: string;
  name: string;
  status: string;
  objective: string;
  insights?: {
    spend: number;
    impressions: number;
    clicks: number;
    ctr: number;
    cpc: number;
    cpm: number;
  };
}

export interface AiRecommendation {
  title: string;
  description: string;
  severity: 'high' | 'medium' | 'low';
  action: string;
}