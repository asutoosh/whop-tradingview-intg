/**
 * RapidAPI TradingView REST API Integration
 * Used to manage indicator access
 * 
 * API Documentation: https://rapidapi.com/financetrading/api/tradingview-rest
 */

const RAPIDAPI_HOST = process.env.RAPIDAPI_HOST || 'tradingview-rest.p.rapidapi.com';
const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY || '';

interface AccessParams {
  tv_username: string;
  pub_id: string;
  session_id: string;
  session_secret: string;
  expire_at?: string; // Optional expiration date
}

interface RapidAPIResponse {
  success: boolean;
  message?: string;
  error?: string;
  data?: unknown;
}

interface CookieResponse {
  success: boolean;
  sessionId?: string;
  sessionSecret?: string;
  error?: string;
}

/**
 * Get TradingView session cookies by logging in
 * This is used to obtain session credentials for a TradingView account
 */
export async function getTradingViewCookie(params: {
  username: string;
  password: string;
  twoFACode?: string;
}): Promise<CookieResponse> {
  const { username, password, twoFACode } = params;
  
  console.log(`[RapidAPI] Getting cookie for username=${username}`);
  
  if (!RAPIDAPI_KEY) {
    console.warn('[RapidAPI] No API key configured');
    return { success: false, error: 'No RapidAPI key configured' };
  }

  try {
    const response = await fetch(`https://${RAPIDAPI_HOST}/get-cookie/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-rapidapi-key': RAPIDAPI_KEY,
        'x-rapidapi-host': RAPIDAPI_HOST,
      },
      body: JSON.stringify({
        username,
        password,
        ...(twoFACode && { twoFACode }),
      }),
    });

    const text = await response.text();
    console.log(`[RapidAPI] Get cookie response: ${response.status}`);
    console.log(`[RapidAPI] Get cookie response body:`, text);

    if (!response.ok) {
      return { 
        success: false, 
        error: `HTTP ${response.status}: ${text}` 
      };
    }

    try {
      const data = JSON.parse(text);
      console.log(`[RapidAPI] Parsed cookie data keys:`, Object.keys(data));
      
      // Response is nested: { message: "Successful!", data: { sessionid, sessionid_sign, device_t } }
      const responseData = data.data || data;
      
      // Try all possible field names the API might use
      const sessionId = responseData.sessionid || responseData.sessionId || responseData.session_id || responseData.cookie || responseData.session;
      const sessionSecret = responseData.sessionid_sign || responseData.session_signature || responseData.sessionSecret || responseData.session_secret || responseData.signature;
      
      console.log(`[RapidAPI] Extracted sessionId:`, sessionId ? `found (${sessionId.substring(0, 8)}...)` : 'NOT FOUND');
      console.log(`[RapidAPI] Extracted sessionSecret:`, sessionSecret ? `found (${sessionSecret.substring(0, 8)}...)` : 'NOT FOUND');
      
      if (!sessionId || !sessionSecret) {
        // If standard fields not found, log all data for debugging
        console.log(`[RapidAPI] Full response data:`, JSON.stringify(data, null, 2));
        return { success: false, error: `Could not find session credentials in response. Keys: ${Object.keys(responseData).join(', ')}` };
      }
      
      return { 
        success: true, 
        sessionId,
        sessionSecret,
      };
    } catch (e) {
      console.error(`[RapidAPI] Parse error:`, e);
      return { success: false, error: 'Failed to parse response' };


    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('[RapidAPI] Get cookie error:', errorMessage);
    return { success: false, error: errorMessage };
  }
}

/**
 * Grant TradingView indicator access to a user
 * Endpoint: POST /extend-access/
 * Docs: https://rapidapi.com/financetrading/api/tradingview-rest
 */
export async function grantAccess(params: AccessParams): Promise<RapidAPIResponse> {
  const { tv_username, pub_id, session_id, session_secret, expire_at } = params;
  
  console.log(`[RapidAPI] Granting access: username=${tv_username}, pub_id=${pub_id}`);
  
  // If no RapidAPI key, log and return mock success
  if (!RAPIDAPI_KEY) {
    console.warn('[RapidAPI] No API key configured - simulating success');
    return { success: true, message: 'Simulated - no API key' };
  }

  // Calculate expiration date (default: 1 year from now)
  const expirationDate = expire_at || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  try {
    // Endpoint: POST /extend-access/
    const response = await fetch(`https://${RAPIDAPI_HOST}/extend-access/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-rapidapi-key': RAPIDAPI_KEY,
        'x-rapidapi-host': RAPIDAPI_HOST,
      },
      body: JSON.stringify({
        sessionId: session_id,
        sessionIdSign: session_secret,
        indicators_and_users_to_be_extended: [
          {
            indicator_url: pub_id,  // This should be the indicator URL or pub ID
            users: [tv_username],
            expiration_date: expirationDate,
          }
        ],
      }),
    });

    const text = await response.text();
    console.log(`[RapidAPI] Grant response: ${response.status} - ${text}`);

    if (!response.ok) {
      return { 
        success: false, 
        error: `HTTP ${response.status}: ${text}` 
      };
    }

    try {
      const data = JSON.parse(text);
      return { success: true, message: data.message || 'Access granted', data };
    } catch {
      return { success: true, message: text || 'Access granted' };
    }
  } catch (error) {



    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('[RapidAPI] Grant error:', errorMessage);
    return { success: false, error: errorMessage };
  }
}

/**
 * Revoke TradingView indicator access from a user
 * Endpoint: DELETE /access/{username}
 */
export async function revokeAccess(params: Omit<AccessParams, 'expire_at'>): Promise<RapidAPIResponse> {
  const { tv_username, pub_id, session_id, session_secret } = params;
  
  console.log(`[RapidAPI] Revoking access: username=${tv_username}, pub_id=${pub_id}`);
  
  // If no RapidAPI key, log and return mock success
  if (!RAPIDAPI_KEY) {
    console.warn('[RapidAPI] No API key configured - simulating success');
    return { success: true, message: 'Simulated - no API key' };
  }

  try {
    // Endpoint: DELETE /access/{username}
    const response = await fetch(`https://${RAPIDAPI_HOST}/access/${encodeURIComponent(tv_username)}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'x-rapidapi-key': RAPIDAPI_KEY,
        'x-rapidapi-host': RAPIDAPI_HOST,
      },
      body: JSON.stringify({
        sessionid: session_id,
        sessionid_sign: session_secret,
        pine_ids: [pub_id],
      }),
    });


    const text = await response.text();
    console.log(`[RapidAPI] Revoke response: ${response.status} - ${text}`);

    if (!response.ok) {
      return { 
        success: false, 
        error: `HTTP ${response.status}: ${text}` 
      };
    }

    try {
      const data = JSON.parse(text);
      return { success: true, message: data.message || 'Access revoked', data };
    } catch {
      return { success: true, message: text || 'Access revoked' };
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('[RapidAPI] Revoke error:', errorMessage);
    return { success: false, error: errorMessage };
  }
}

/**
 * Get list of users with access to an indicator
 * Endpoint: POST /get-access/
 */
export async function listAccess(params: {
  pub_id: string;
  session_id: string;
  session_secret: string;
}): Promise<{ success: boolean; users?: string[]; error?: string }> {
  const { pub_id, session_id, session_secret } = params;
  
  if (!RAPIDAPI_KEY) {
    console.warn('[RapidAPI] No API key configured');
    return { success: false, error: 'No API key configured' };
  }

  try {
    const response = await fetch(`https://${RAPIDAPI_HOST}/get-access/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-rapidapi-key': RAPIDAPI_KEY,
        'x-rapidapi-host': RAPIDAPI_HOST,
      },
      body: JSON.stringify({
        sessionid: session_id,
        session_signature: session_secret,
        pine_id: pub_id,
      }),
    });

    const text = await response.text();
    
    if (!response.ok) {
      return { success: false, error: `HTTP ${response.status}: ${text}` };
    }

    const data = JSON.parse(text);
    return { success: true, users: data.users || data.access_list || [] };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, error: errorMessage };
  }
}

/**
 * Get list of indicators owned by the account
 * Endpoint: POST /get-pine-ids/
 */
export async function getIndicators(params: {
  session_id: string;
  session_secret: string;
}): Promise<{ success: boolean; indicators?: { id: string; name: string }[]; error?: string }> {
  const { session_id, session_secret } = params;
  
  if (!RAPIDAPI_KEY) {
    console.warn('[RapidAPI] No API key configured');
    return { success: false, error: 'No API key configured' };
  }

  try {
    const response = await fetch(`https://${RAPIDAPI_HOST}/get-pine-ids/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-rapidapi-key': RAPIDAPI_KEY,
        'x-rapidapi-host': RAPIDAPI_HOST,
      },
      body: JSON.stringify({
        sessionid: session_id,
        session_signature: session_secret,
      }),
    });

    const text = await response.text();
    
    if (!response.ok) {
      return { success: false, error: `HTTP ${response.status}: ${text}` };
    }

    const data = JSON.parse(text);
    return { success: true, indicators: data.pine_ids || data.indicators || [] };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, error: errorMessage };
  }
}
