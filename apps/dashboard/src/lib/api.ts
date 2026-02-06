const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

// Store API key in localStorage for demo purposes
// In production, use secure cookie or session
export function getApiKey(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('webhook_vault_api_key');
}

export function setApiKey(key: string) {
  localStorage.setItem('webhook_vault_api_key', key);
}

async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const apiKey = getApiKey();

  const res = await fetch(`${API_URL}/api${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(apiKey && { Authorization: `Bearer ${apiKey}` }),
      ...options.headers,
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(error.message || 'API request failed');
  }

  return res.json();
}

// Auth API
export const authApi = {
  createKey: (name: string) =>
    fetchApi<{ id: string; key: string; keyPrefix: string }>('/auth/keys', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),

  listKeys: () =>
    fetchApi<Array<{ id: string; name: string; keyPrefix: string; lastUsedAt: string | null }>>(
      '/auth/keys',
    ),
};

// Endpoints API
export const endpointsApi = {
  list: (page = 1) =>
    fetchApi<{
      data: Array<{
        id: string;
        url: string;
        description: string | null;
        isActive: boolean;
        deliveryCount: number;
        createdAt: string;
      }>;
      total: number;
      hasMore: boolean;
    }>(`/endpoints?page=${page}`),

  get: (id: string) =>
    fetchApi<{
      id: string;
      url: string;
      description: string | null;
      isActive: boolean;
    }>(`/endpoints/${id}`),

  create: (data: { url: string; description?: string }) =>
    fetchApi<{ id: string; url: string; secret: string }>('/endpoints', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: { url?: string; description?: string; isActive?: boolean }) =>
    fetchApi(`/endpoints/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    fetchApi(`/endpoints/${id}`, { method: 'DELETE' }),

  rotateSecret: (id: string) =>
    fetchApi<{ secret: string }>(`/endpoints/${id}/rotate-secret`, {
      method: 'POST',
    }),
};

// Deliveries API
export const deliveriesApi = {
  list: (options?: { endpointId?: string; status?: string; page?: number }) =>
    fetchApi<{
      data: Array<{
        id: string;
        endpointId: string;
        eventType: string;
        status: string;
        attempts: number;
        lastError: string | null;
        lastStatusCode: number | null;
        createdAt: string;
        completedAt: string | null;
        endpoint: { url: string };
      }>;
      total: number;
      hasMore: boolean;
    }>(
      `/webhooks/deliveries?${new URLSearchParams(
        Object.entries(options || {})
          .filter(([, v]) => v !== undefined)
          .map(([k, v]) => [k, String(v)]),
      )}`,
    ),

  get: (id: string) =>
    fetchApi<{
      id: string;
      payload: Record<string, unknown>;
      eventType: string;
      status: string;
      attempts: number;
      lastError: string | null;
    }>(`/webhooks/deliveries/${id}`),

  retry: (id: string) =>
    fetchApi(`/webhooks/deliveries/${id}/retry`, { method: 'POST' }),

  stats: () =>
    fetchApi<{
      queue: { waiting: number; active: number; completed: number; failed: number; delayed: number };
      deliveries: { pending: number; processing: number; success: number; failed: number };
    }>('/webhooks/stats'),
};
