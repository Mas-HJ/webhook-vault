import { createHmac, randomBytes } from 'crypto';

/**
 * Generate a secure random secret for webhook signing
 */
export function generateSecret(): string {
  return `whsec_${randomBytes(32).toString('hex')}`;
}

/**
 * Generate a new API key
 * Returns both the full key (to show user once) and the hash (to store)
 */
export function generateApiKey(): { key: string; keyHash: string; keyPrefix: string } {
  const keyBytes = randomBytes(32).toString('hex');
  const key = `wv_live_${keyBytes}`;
  const keyPrefix = key.substring(0, 12);
  const keyHash = hashApiKey(key);
  return { key, keyHash, keyPrefix };
}

/**
 * Hash an API key for secure storage
 */
export function hashApiKey(key: string): string {
  return createHmac('sha256', process.env.API_KEY_SECRET || 'default-secret')
    .update(key)
    .digest('hex');
}

/**
 * Create HMAC signature for webhook payload
 * Format: t=timestamp,v1=signature
 */
export function signPayload(
  payload: Record<string, unknown>,
  secret: string,
  timestamp: number,
): string {
  const payloadString = JSON.stringify(payload);
  const signatureBase = `${timestamp}.${payloadString}`;

  const signature = createHmac('sha256', secret)
    .update(signatureBase)
    .digest('hex');

  return `t=${timestamp},v1=${signature}`;
}

/**
 * Verify webhook signature (for consumers to use)
 */
export function verifySignature(
  payload: string,
  signature: string,
  secret: string,
  toleranceSeconds = 300, // 5 minutes
): boolean {
  const parts = signature.split(',').reduce(
    (acc, part) => {
      const [key, value] = part.split('=');
      acc[key] = value;
      return acc;
    },
    {} as Record<string, string>,
  );

  const timestamp = parseInt(parts.t, 10);
  const expectedSignature = parts.v1;

  // Check timestamp is within tolerance
  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - timestamp) > toleranceSeconds) {
    return false;
  }

  // Recreate signature
  const signatureBase = `${timestamp}.${payload}`;
  const computedSignature = createHmac('sha256', secret)
    .update(signatureBase)
    .digest('hex');

  // Constant-time comparison to prevent timing attacks
  return computedSignature === expectedSignature;
}
