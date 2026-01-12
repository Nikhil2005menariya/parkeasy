// API Configuration and helpers
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';

// Token management
export const getToken = (): string | null => {
  return localStorage.getItem('parking_token');
};

export const setToken = (token: string): void => {
  localStorage.setItem('parking_token', token);
};

export const removeToken = (): void => {
  localStorage.removeItem('parking_token');
};

export const getRole = (): string | null => {
  return localStorage.getItem('parking_role');
};

export const setRole = (role: string): void => {
  localStorage.setItem('parking_role', role);
};

// API Request helper
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || 'Request failed');
  }

  return response.json();
}

// Auth APIs
export const authApi = {
  sendOtp: (email: string) =>
    apiRequest<{ message: string }>('/api/auth/send-otp', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  verifyOtp: (email: string, otp: string, password: string, role: 'USER' | 'ADMIN' = 'USER') =>
    apiRequest<{ message: string }>('/api/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp, password, role }),
    }),

  login: (email: string, password: string) =>
    apiRequest<{ token: string; role: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
};

// Parking APIs
export interface ParkingLocation {
  _id: string;
  name: string;
  type: string;
  address: string;
  geo: {
    coordinates: [number, number]; // [lng, lat]
  };
  totalSlots: number;
  availableSlots: number;
  baseRate: number;
  evSlots: number;
}

export interface Slot {
  _id: string;
  slotNumber: string;
  slotType: 'CAR' | 'BIKE' | 'EV';
  status: 'AVAILABLE' | 'OCCUPIED';
}

export interface Session {
  id: string;
  durationMinutes: number;
  amount: number;
  startTime: string;
  endTime: string;
  status: string;
}

export interface CreateLocationPayload {
  name: string;
  type: 'MALL' | 'STREET' | 'OFFICE';
  address: string;
  latitude: number;
  longitude: number;
  totalSlots: number;
  baseRate: number;
  evSlots?: number;
}

export const parkingApi = {
  getNearby: (lat: number, lng: number, radius: number = 3000) =>
    apiRequest<ParkingLocation[]>(
      `/api/parking/nearby?lat=${lat}&lng=${lng}&radius=${radius}`
    ),

  getSlots: (locationId: string) =>
    apiRequest<Slot[]>(`/api/slots/location/${locationId}`),

  occupySlot: (slotId: string) =>
    apiRequest<{ message: string }>(`/api/slots/occupy/${slotId}`, {
      method: 'POST',
    }),

  freeSlot: (slotId: string) =>
    apiRequest<{ message: string; session: Session }>(`/api/slots/free/${slotId}`, {
      method: 'POST',
    }),

  createLocation: (data: CreateLocationPayload) =>
    apiRequest<ParkingLocation>('/api/parking', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// Payment APIs
export interface PaymentIntent {
  invoiceId: string;
  amount: number;
  currency: string;
  status: string;
}

export const paymentApi = {
  createIntent: (sessionId: string) =>
    apiRequest<PaymentIntent>('/api/payments/intent', {
      method: 'POST',
      body: JSON.stringify({ sessionId }),
    }),

  confirmPayment: (invoiceId: string, providerRef: string) =>
    apiRequest<{ message: string; invoice: { status: string } }>('/api/payments/confirm', {
      method: 'POST',
      body: JSON.stringify({ invoiceId, providerRef }),
    }),
};

// User Session interface
export interface UserSession {
  sessionId: string;
  status: 'ACTIVE' | 'COMPLETED';
  startTime: string;
  endTime: string | null;
  durationMinutes: number;
  amount: number;
  location: {
    name: string;
    address: string;
  };
  slot: {
    slotNumber: string;
    slotType: 'CAR' | 'BIKE' | 'EV';
  };
}

// Sessions API
export const sessionsApi = {
  getMySessions: () =>
    apiRequest<UserSession[]>('/api/sessions/my'),
};

// Analytics APIs
export interface Utilization {
  totalSessions: number;
  totalMinutes: number;
  averageMinutesPerSession: number;
}

export interface DemandByHour {
  hour: number;
  sessions: number;
}

export interface HeatmapPoint {
  lat: number;
  lng: number;
  intensity: number;
  name: string;
  locationId?: string;
  availableSlots?: number;
  totalSlots?: number;
}

export const analyticsApi = {
  getUtilization: (locationId: string) =>
    apiRequest<Utilization>(`/api/analytics/utilization/${locationId}`),

  getDemandByHour: (locationId: string) =>
    apiRequest<DemandByHour[]>(`/api/analytics/demand/hour/${locationId}`),

  getHeatmap: () =>
    apiRequest<HeatmapPoint[]>('/api/analytics/heatmap'),
};
