import { AdAccount, InsightRow, ReportingLevel, SyncStatus } from '../types';

const API_BASE_URL = 'https://meta-ads-manager-pro-ai-565402040796.us-west1.run.app';

let isDemoMode = false;

export const enableDemoMode = () => {
  isDemoMode = true;
};

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorText = await response.text();
    throw new ApiError(response.status, `API Error: ${response.status} - ${errorText}`);
  }
  return response.json();
}

// --- Mock Data Generators ---

const generateMockAccounts = (): AdAccount[] => [
  { id: 'act_demo_101', name: 'Demo Portfolio (North America)', currency: 'USD', timezone_name: 'America/Los_Angeles' },
  { id: 'act_demo_102', name: 'Demo E-commerce (EU)', currency: 'EUR', timezone_name: 'Europe/Paris' },
];

const generateMockInsights = (level: ReportingLevel): InsightRow[] => {
  const rows: InsightRow[] = [];
  const now = new Date();
  
  // Generate 30 days of data
  for (let i = 0; i < 30; i++) {
    const date = new Date(now.getTime() - (29 - i) * 86400000).toISOString().split('T')[0];
    
    // Create a few entities per day
    for (let j = 1; j <= 3; j++) {
      const baseMetrics = {
        spend: Math.random() * 500 + 100,
        impressions: Math.floor(Math.random() * 10000) + 1000,
        clicks: Math.floor(Math.random() * 300) + 20,
        actions: Math.floor(Math.random() * 30) + 1,
      };
      
      rows.push({
        date,
        account_id: 'act_demo_101',
        campaign_id: `cmp_${j}`,
        campaign_name: `Demo Campaign ${j} - ${j === 1 ? 'Awareness' : j === 2 ? 'Traffic' : 'Sales'}`,
        adset_id: level !== ReportingLevel.CAMPAIGN ? `adset_${j}_a` : undefined,
        adset_name: level !== ReportingLevel.CAMPAIGN ? `Demo AdSet ${j}-A` : undefined,
        ad_id: level === ReportingLevel.AD ? `ad_${j}_a_1` : undefined,
        ad_name: level === ReportingLevel.AD ? `Demo Ad ${j}-A-1` : undefined,
        ...baseMetrics,
        reach: Math.floor(baseMetrics.impressions * 0.8),
        cpc: baseMetrics.spend / baseMetrics.clicks,
        cpm: (baseMetrics.spend / baseMetrics.impressions) * 1000,
        ctr: (baseMetrics.clicks / baseMetrics.impressions) * 100
      });
    }
  }
  return rows;
};

// --- Ad Accounts ---

export const fetchAdAccounts = async (): Promise<AdAccount[]> => {
  if (isDemoMode) {
    return new Promise(resolve => setTimeout(() => resolve(generateMockAccounts()), 600));
  }
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/adaccounts`);
    const data = await handleResponse<{ data: AdAccount[] }>(response);
    return data.data;
  } catch (error) {
    console.error("Failed to fetch ad accounts:", error);
    throw error;
  }
};

// --- Insights (BigQuery Backed) ---

interface FetchInsightsParams {
  accountId: string;
  level: ReportingLevel;
  dateStart: string; // YYYY-MM-DD
  dateStop: string;  // YYYY-MM-DD
}

export const fetchInsights = async ({
  accountId,
  level,
  dateStart,
  dateStop
}: FetchInsightsParams): Promise<InsightRow[]> => {
  if (isDemoMode) {
    return new Promise(resolve => setTimeout(() => resolve(generateMockInsights(level)), 800));
  }

  try {
    const params = new URLSearchParams({
      account_id: accountId,
      level: level,
      date_from: dateStart,
      date_to: dateStop,
    });

    const response = await fetch(`${API_BASE_URL}/api/insights?${params.toString()}`);
    const data = await handleResponse<{ data: InsightRow[] }>(response);
    return data.data;
  } catch (error) {
    console.error("Failed to fetch insights:", error);
    throw error;
  }
};

// --- Synchronization ---

export const getSyncStatus = async (accountId: string): Promise<SyncStatus> => {
  if (isDemoMode) {
     return {
        account_id: accountId,
        last_synced_at: new Date().toISOString(),
        status: 'SUCCESS'
     };
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/sync/status?account_id=${accountId}`);
    return await handleResponse<SyncStatus>(response);
  } catch (error) {
    console.warn("Failed to fetch sync status, returning unknown state", error);
    return {
      account_id: accountId,
      last_synced_at: null,
      status: 'IDLE',
      error_message: 'Could not reach sync service'
    };
  }
};

export const triggerSync = async (accountId: string, dateStart: string, dateStop: string): Promise<void> => {
  if (isDemoMode) {
      return new Promise(resolve => setTimeout(resolve, 1500));
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        account_id: accountId,
        date_start: dateStart,
        date_stop: dateStop
      })
    });
    await handleResponse(response);
  } catch (error) {
    console.error("Failed to trigger sync:", error);
    throw error;
  }
};

// --- Utilities ---

export const exportToCSV = (data: InsightRow[], filename: string) => {
  if (!data || !data.length) return;

  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => headers.map(fieldName => {
      // @ts-ignore
      const val = row[fieldName];
      return typeof val === 'string' ? `"${val}"` : val;
    }).join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
