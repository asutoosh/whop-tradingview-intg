/**
 * WHOP SDK initialization
 * Used for webhook signature validation
 */

// Note: The @whop/sdk package requires the webhook key to be base64 encoded
export function createWhopClient() {
  const webhookSecret = process.env.WHOP_WEBHOOK_SECRET || '';
  const apiKey = process.env.WHOP_API_KEY || '';
  const appId = process.env.WHOP_APP_ID || '';

  return {
    apiKey,
    appId,
    webhookKey: Buffer.from(webhookSecret).toString('base64'),
  };
}

/**
 * Validate webhook signature from WHOP
 * Based on Standard Webhooks specification
 */
export function validateWebhookSignature(
  payload: string,
  headers: Record<string, string | string[] | undefined>
): boolean {
  const crypto = require('crypto');
  
  const webhookSecret = process.env.WHOP_WEBHOOK_SECRET || '';
  const signature = headers['webhook-signature'] || headers['Webhook-Signature'];
  const timestamp = headers['webhook-timestamp'] || headers['Webhook-Timestamp'];
  const webhookId = headers['webhook-id'] || headers['Webhook-Id'];

  if (!signature || !timestamp || !webhookId) {
    console.error('Missing webhook headers');
    return false;
  }

  const signatureString = typeof signature === 'string' ? signature : signature[0];
  const timestampString = typeof timestamp === 'string' ? timestamp : timestamp[0];
  const idString = typeof webhookId === 'string' ? webhookId : webhookId[0];

  // Check timestamp is not too old (5 minute tolerance)
  const now = Math.floor(Date.now() / 1000);
  const webhookTimestamp = parseInt(timestampString, 10);
  if (Math.abs(now - webhookTimestamp) > 300) {
    console.error('Webhook timestamp too old');
    return false;
  }

  // Build signed content
  const signedContent = `${idString}.${timestampString}.${payload}`;
  
  // Parse signature (format: v1,signature1 v1,signature2)
  const signatures = signatureString.split(' ');
  
  for (const sig of signatures) {
    const [version, sigValue] = sig.split(',');
    if (version !== 'v1') continue;

    // Compute expected signature
    const secretBytes = Buffer.from(webhookSecret.replace('whsec_', ''), 'base64');
    const expectedSig = crypto
      .createHmac('sha256', secretBytes)
      .update(signedContent)
      .digest('base64');

    if (sigValue === expectedSig) {
      return true;
    }
  }

  console.error('No matching signature found');
  return false;
}

/**
 * Parse and validate webhook payload
 */
export interface WhopWebhookPayload {
  id: string;
  type: string;
  data: {
    id?: string;
    product_id?: string;
    plan_id?: string;
    user?: {
      id: string;
      email?: string;
      username?: string;
    };
    customer?: {
      id: string;
      email?: string;
    };
    metadata?: Record<string, string>;
    [key: string]: unknown;
  };
}

export function parseWebhookPayload(payloadString: string): WhopWebhookPayload | null {
  try {
    return JSON.parse(payloadString) as WhopWebhookPayload;
  } catch (e) {
    console.error('Failed to parse webhook payload:', e);
    return null;
  }
}

/**
 * Extract TradingView username from webhook payload
 * Checks multiple possible locations in the payload
 */
export function extractTradingViewUsername(data: WhopWebhookPayload['data']): string | null {
  // Priority order for finding username:
  // 1. metadata.tradingview_username
  // 2. metadata.tv_username
  // 3. metadata.trading_view_username
  // 4. user.username (fallback)
  
  const metadata = data.metadata || {};
  
  return (
    metadata.tradingview_username ||
    metadata.tv_username ||
    metadata.trading_view_username ||
    data.user?.username ||
    null
  );
}

/**
 * Extract product ID from webhook payload
 */
export function extractProductId(data: WhopWebhookPayload['data']): string | null {
  return data.product_id || data.plan_id || data.metadata?.product_id || null;
}
