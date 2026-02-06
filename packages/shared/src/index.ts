// Delivery status enum
export const DeliveryStatus = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  SUCCESS: 'success',
  FAILED: 'failed',
} as const;

export type DeliveryStatus = (typeof DeliveryStatus)[keyof typeof DeliveryStatus];

// API types
export interface CreateEndpointDto {
  url: string;
  description?: string;
}

export interface EndpointResponse {
  id: string;
  url: string;
  description: string | null;
  secret: string; // Only returned on creation
  isActive: boolean;
  createdAt: string;
}

export interface SendWebhookDto {
  endpointId: string;
  eventType: string;
  payload: Record<string, unknown>;
  idempotencyKey?: string;
}

export interface DeliveryResponse {
  id: string;
  endpointId: string;
  eventType: string;
  payload: Record<string, unknown>;
  status: DeliveryStatus;
  attempts: number;
  lastError: string | null;
  lastStatusCode: number | null;
  createdAt: string;
  completedAt: string | null;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

// Queue job data
export interface WebhookJobData {
  deliveryId: string;
  endpointId: string;
  endpointUrl: string;
  endpointSecret: string;
  eventType: string;
  payload: Record<string, unknown>;
}

// Webhook signature header name
export const SIGNATURE_HEADER = 'x-webhook-signature';
export const TIMESTAMP_HEADER = 'x-webhook-timestamp';
export const EVENT_TYPE_HEADER = 'x-webhook-event';
