import {
  User,
  AwsCatalogItem,
  UserSelectedService,
  ServiceCostItem,
  CostSummary,
  AnomalyItem,
  HistoricalDataPoint,
  WhatIfResponse,
  ForecastResponse,
  PriceMonitorItem,
  AlertItem,
} from '../types';

const TOKEN_KEY = 'clyro_auth_token';
const USER_KEY = 'clyro_auth_user';

export const authStorage = {
  getToken: () => localStorage.getItem(TOKEN_KEY),
  setToken: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clearToken: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
  getUser: (): User | null => {
    const raw = localStorage.getItem(USER_KEY);
    try {
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  setUser: (user: User) => localStorage.setItem(USER_KEY, JSON.stringify(user)),
};

async function apiRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = authStorage.getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(endpoint, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }

  return data as T;
}

export const api = {
  // Auth
  signup: async (payload: any) => {
    const data = await apiRequest<{ token: string; user: User }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    authStorage.setToken(data.token);
    authStorage.setUser(data.user);
    return data;
  },

  login: async (payload: any) => {
    const data = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    authStorage.setToken(data.token);
    authStorage.setUser(data.user);
    return data;
  },

  logout: async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    } finally {
      authStorage.clearToken();
    }
  },

  getMe: async () => {
    const data = await apiRequest<{ user: User }>('/api/auth/me');
    authStorage.setUser(data.user);
    return data.user;
  },

  // Services
  getCatalogServices: async () => {
    const data = await apiRequest<{ services: AwsCatalogItem[] }>('/api/services');
    return data.services;
  },

  getSelectedServices: async () => {
    const data = await apiRequest<{ services: UserSelectedService[] }>('/api/services/selected');
    return data.services;
  },

  saveSelectedServices: async (serviceIds: string[]) => {
    return apiRequest<{ message: string; selected_count: number }>('/api/services/select', {
      method: 'POST',
      body: JSON.stringify({ service_ids: serviceIds }),
    });
  },

  removeService: async (serviceId: string) => {
    return apiRequest<{ message: string }>(`/api/services/${serviceId}`, {
      method: 'DELETE',
    });
  },

  // Costs
  getCostsTable: async () => {
    return apiRequest<{ items: ServiceCostItem[]; is_empty: boolean }>('/api/costs');
  },

  getCostSummary: async () => {
    return apiRequest<CostSummary>('/api/costs/summary');
  },

  getCostHistory: async (period = '30d', service = 'all') => {
    return apiRequest<{
      period: string;
      service: string;
      data: HistoricalDataPoint[];
      currency: string;
    }>(`/api/costs/history?period=${encodeURIComponent(period)}&service=${encodeURIComponent(service)}`);
  },

  // Anomalies
  getAnomalies: async () => {
    return apiRequest<{ anomalies: AnomalyItem[]; has_anomaly: boolean }>('/api/anomalies');
  },

  // What-If
  calculateWhatIf: async (serviceId: string, reductionPct: number) => {
    return apiRequest<WhatIfResponse>('/api/what-if', {
      method: 'POST',
      body: JSON.stringify({ service_id: serviceId, reduction_pct: reductionPct }),
    });
  },

  // Forecast
  getForecast: async (usageIncreasePct: number = 0) => {
    return apiRequest<ForecastResponse>(`/api/forecast?usage_increase_pct=${encodeURIComponent(usageIncreasePct)}`);
  },

  // Prices
  getPrices: async () => {
    const data = await apiRequest<{ prices: PriceMonitorItem[] }>('/api/prices');
    return data.prices;
  },

  checkPriceThreshold: async (threshold: number) => {
    return apiRequest<{ threshold: number; triggered_count: number; alerts_generated: any[] }>('/api/prices/check', {
      method: 'POST',
      body: JSON.stringify({ threshold }),
    });
  },

  // Alerts
  getAlerts: async () => {
    return apiRequest<{ alerts: AlertItem[]; unread_count: number }>('/api/alerts');
  },

  markAlertRead: async (alertId: string) => {
    return apiRequest<{ success: boolean; message: string }>(`/api/alerts/${alertId}/read`, {
      method: 'PATCH',
    });
  },

  clearAlert: async (alertId: string) => {
    return apiRequest<{ success: boolean; message: string }>(`/api/alerts/${alertId}`, {
      method: 'DELETE',
    });
  },

  clearAllAlerts: async () => {
    return apiRequest<{ success: boolean; message: string }>('/api/alerts', {
      method: 'DELETE',
    });
  },

  // Demo Reset
  resetDemoData: async () => {
    return apiRequest<{ message: string }>('/api/demo/reset', {
      method: 'POST',
    });
  },
};
