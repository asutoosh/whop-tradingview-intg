import { NextRequest, NextResponse } from 'next/server';
import { getAllCreds, upsertCred, deleteCred, Credential } from '@/lib/db';

/**
 * Admin endpoint for managing TradingView credential sets
 */

// GET - List all credential sets (names only, secrets hidden)
export async function GET() {
  try {
    const creds = getAllCreds();
    
    // Hide sensitive data
    const safeCreds = creds.map((c: Credential) => ({
      id: c.id,
      name: c.name,
      session_id_preview: c.session_id.substring(0, 8) + '...',
      created_at: c.created_at,
      updated_at: c.updated_at,
    }));

    return NextResponse.json({ creds: safeCreds });
  } catch (error) {
    console.error('[Admin/Creds] GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch credentials' }, { status: 500 });
  }
}

// POST - Add or update credential set
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, session_id, session_secret } = body;

    // Validation
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    if (!session_id || typeof session_id !== 'string' || session_id.trim().length === 0) {
      return NextResponse.json({ error: 'Session ID is required' }, { status: 400 });
    }

    if (!session_secret || typeof session_secret !== 'string' || session_secret.trim().length === 0) {
      return NextResponse.json({ error: 'Session Secret is required' }, { status: 400 });
    }

    // Sanitize name (alphanumeric and underscores only)
    const sanitizedName = name.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');

    upsertCred(sanitizedName, session_id.trim(), session_secret.trim());

    return NextResponse.json({ 
      success: true, 
      message: `Credential set '${sanitizedName}' saved` 
    });
  } catch (error) {
    console.error('[Admin/Creds] POST error:', error);
    return NextResponse.json({ error: 'Failed to save credentials' }, { status: 500 });
  }
}

// DELETE - Remove credential set
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const name = searchParams.get('name');

    if (!name) {
      return NextResponse.json({ error: 'Name parameter is required' }, { status: 400 });
    }

    deleteCred(name);

    return NextResponse.json({ 
      success: true, 
      message: `Credential set '${name}' deleted` 
    });
  } catch (error) {
    console.error('[Admin/Creds] DELETE error:', error);
    return NextResponse.json({ error: 'Failed to delete credentials' }, { status: 500 });
  }
}
