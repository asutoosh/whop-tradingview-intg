import { NextRequest, NextResponse } from 'next/server';
import { getTradingViewCookie } from '@/lib/rapidapi';
import { upsertCred } from '@/lib/db';

/**
 * Admin endpoint to get TradingView session cookies
 * This allows automatic credential retrieval from the admin panel
 * 
 * POST /api/admin/get-cookie
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, username, password, twoFACode, autoSave } = body;

    // Validation
    if (!username || typeof username !== 'string') {
      return NextResponse.json({ error: 'TradingView username is required' }, { status: 400 });
    }

    if (!password || typeof password !== 'string') {
      return NextResponse.json({ error: 'TradingView password is required' }, { status: 400 });
    }

    // Call RapidAPI to get cookie
    const result = await getTradingViewCookie({
      username: username.trim(),
      password: password.trim(),
      twoFACode: twoFACode?.trim(),
    });

    if (!result.success) {
      return NextResponse.json({ 
        success: false, 
        error: result.error || 'Failed to get session credentials' 
      }, { status: 400 });
    }

    // If autoSave is true and name is provided, save the credentials
    if (autoSave && name && result.sessionId && result.sessionSecret) {
      const sanitizedName = name.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
      upsertCred(sanitizedName, result.sessionId, result.sessionSecret);
      
      return NextResponse.json({ 
        success: true, 
        message: `Credentials saved as '${sanitizedName}'`,
        sessionId_preview: result.sessionId.substring(0, 8) + '...',
      });
    }

    // Return the credentials for manual saving
    return NextResponse.json({ 
      success: true, 
      sessionId: result.sessionId,
      sessionSecret: result.sessionSecret,
      message: 'Session credentials retrieved. Save them to a credential set.',
    });
  } catch (error) {
    console.error('[Admin/GetCookie] Error:', error);
    return NextResponse.json({ error: 'Failed to get session credentials' }, { status: 500 });
  }
}
