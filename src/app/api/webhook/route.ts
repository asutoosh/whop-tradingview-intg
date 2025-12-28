import { NextRequest, NextResponse } from 'next/server';
import {
  validateWebhookSignature,
  parseWebhookPayload,
  extractTradingViewUsername,
  extractProductId,
} from '@/lib/whop';
import {
  isEventProcessed,
  markEventProcessed,
  getMappingByProductId,
  getCredByName,
  logAccess,
} from '@/lib/db';
import { grantAccess, revokeAccess } from '@/lib/rapidapi';

/**
 * WHOP Webhook Handler
 * Receives events from WHOP and manages TradingView access accordingly
 */
export async function POST(request: NextRequest) {
  console.log('[Webhook] Received webhook request');

  try {
    // Get raw body for signature validation
    const body = await request.text();
    const headers: Record<string, string | string[] | undefined> = {};
    request.headers.forEach((value, key) => {
      headers[key] = value;
    });

    // Validate webhook signature (skip in development if test mode enabled)
    const webhookSecret = process.env.WHOP_WEBHOOK_SECRET;
    const isTestMode = process.env.WEBHOOK_TEST_MODE === 'true' || !webhookSecret || webhookSecret === 'whsec_xxxxxxxxxxxxx';
    
    if (isTestMode) {
      console.log('[Webhook] TEST MODE - skipping signature validation');
    } else {
      const isValid = validateWebhookSignature(body, headers);
      if (!isValid) {
        console.error('[Webhook] Invalid signature');
        return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
      }
    }


    // Parse payload
    const payload = parseWebhookPayload(body);
    if (!payload) {
      console.error('[Webhook] Failed to parse payload');
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    console.log(`[Webhook] Event: ${payload.type}, ID: ${payload.id}`);

    // Return 200 quickly (WHOP recommends fast response)
    // Process in background - but since we're serverless, we do it inline
    
    // Check idempotency
    if (isEventProcessed(payload.id)) {
      console.log(`[Webhook] Event ${payload.id} already processed`);
      return NextResponse.json({ status: 'already_processed' }, { status: 200 });
    }

    // Mark as processed immediately to prevent duplicates
    markEventProcessed(payload.id, payload.type);

    // Handle different event types
    switch (payload.type) {
      case 'payment.succeeded':
      case 'membership.activated':
        await handleAccessGrant(payload);
        break;

      case 'membership.deactivated':
      case 'payment.refunded':
        await handleAccessRevoke(payload);
        break;

      default:
        console.log(`[Webhook] Unhandled event type: ${payload.type}`);
    }

    return NextResponse.json({ status: 'ok' }, { status: 200 });
  } catch (error) {
    console.error('[Webhook] Error:', error);
    // Still return 200 to prevent retries for internal errors
    return NextResponse.json({ status: 'error', message: 'Internal error' }, { status: 200 });
  }
}

/**
 * Handle access grant for purchases and activations
 */
async function handleAccessGrant(payload: ReturnType<typeof parseWebhookPayload>) {
  if (!payload) return;

  const productId = extractProductId(payload.data);
  const tvUsername = extractTradingViewUsername(payload.data);

  if (!productId) {
    console.error('[Webhook] No product ID found in payload');
    return;
  }

  if (!tvUsername) {
    console.error('[Webhook] No TradingView username found in payload');
    logAccess('grant', 'UNKNOWN', 'UNKNOWN', 'UNKNOWN', false, payload.id, 'No TradingView username in payload');
    return;
  }

  // Get mapping for this product
  const mapping = getMappingByProductId(productId);
  if (!mapping) {
    console.error(`[Webhook] No mapping found for product: ${productId}`);
    logAccess('grant', tvUsername, 'UNKNOWN', 'UNKNOWN', false, payload.id, `No mapping for product ${productId}`);
    return;
  }

  // Get credentials
  const creds = getCredByName(mapping.cred_set);
  if (!creds) {
    console.error(`[Webhook] No credentials found for set: ${mapping.cred_set}`);
    logAccess('grant', tvUsername, mapping.tv_pub_id, mapping.cred_set, false, payload.id, `No credentials for ${mapping.cred_set}`);
    return;
  }

  // Grant access via RapidAPI
  const result = await grantAccess({
    tv_username: tvUsername,
    pub_id: mapping.tv_pub_id,
    session_id: creds.session_id,
    session_secret: creds.session_secret,
  });

  logAccess(
    'grant',
    tvUsername,
    mapping.tv_pub_id,
    mapping.cred_set,
    result.success,
    payload.id,
    result.error
  );

  console.log(`[Webhook] Access grant ${result.success ? 'succeeded' : 'failed'} for ${tvUsername}`);
}

/**
 * Handle access revocation for cancellations
 */
async function handleAccessRevoke(payload: ReturnType<typeof parseWebhookPayload>) {
  if (!payload) return;

  const productId = extractProductId(payload.data);
  const tvUsername = extractTradingViewUsername(payload.data);

  if (!productId || !tvUsername) {
    console.error('[Webhook] Missing product ID or TradingView username for revoke');
    return;
  }

  // Get mapping for this product
  const mapping = getMappingByProductId(productId);
  if (!mapping) {
    console.error(`[Webhook] No mapping found for product: ${productId}`);
    return;
  }

  // Get credentials
  const creds = getCredByName(mapping.cred_set);
  if (!creds) {
    console.error(`[Webhook] No credentials found for set: ${mapping.cred_set}`);
    return;
  }

  // Revoke access via RapidAPI
  const result = await revokeAccess({
    tv_username: tvUsername,
    pub_id: mapping.tv_pub_id,
    session_id: creds.session_id,
    session_secret: creds.session_secret,
  });

  logAccess(
    'revoke',
    tvUsername,
    mapping.tv_pub_id,
    mapping.cred_set,
    result.success,
    payload.id,
    result.error
  );

  console.log(`[Webhook] Access revoke ${result.success ? 'succeeded' : 'failed'} for ${tvUsername}`);
}
