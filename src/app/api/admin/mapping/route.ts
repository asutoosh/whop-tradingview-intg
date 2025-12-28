import { NextRequest, NextResponse } from 'next/server';
import { getAllMappings, upsertMapping, deleteMapping, getCredByName, Mapping } from '@/lib/db';

/**
 * Admin endpoint for managing product → indicator mappings
 */

// GET - List all mappings
export async function GET() {
  try {
    const mappings = getAllMappings();

    return NextResponse.json({ mappings });
  } catch (error) {
    console.error('[Admin/Mapping] GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch mappings' }, { status: 500 });
  }
}

// POST - Add or update mapping
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { whop_product_id, tv_pub_id, cred_set } = body;

    // Validation
    if (!whop_product_id || typeof whop_product_id !== 'string' || whop_product_id.trim().length === 0) {
      return NextResponse.json({ error: 'WHOP Product ID is required' }, { status: 400 });
    }

    if (!tv_pub_id || typeof tv_pub_id !== 'string' || tv_pub_id.trim().length === 0) {
      return NextResponse.json({ error: 'TradingView Pub ID is required' }, { status: 400 });
    }

    if (!cred_set || typeof cred_set !== 'string' || cred_set.trim().length === 0) {
      return NextResponse.json({ error: 'Credential Set name is required' }, { status: 400 });
    }

    // Verify credential set exists
    const creds = getCredByName(cred_set.trim());
    if (!creds) {
      return NextResponse.json({ 
        error: `Credential set '${cred_set}' does not exist. Create it first.` 
      }, { status: 400 });
    }

    upsertMapping(
      whop_product_id.trim(), 
      tv_pub_id.trim(), 
      cred_set.trim()
    );

    return NextResponse.json({ 
      success: true, 
      message: `Mapping for '${whop_product_id}' saved` 
    });
  } catch (error) {
    console.error('[Admin/Mapping] POST error:', error);
    return NextResponse.json({ error: 'Failed to save mapping' }, { status: 500 });
  }
}

// DELETE - Remove mapping
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('whop_product_id');

    if (!productId) {
      return NextResponse.json({ error: 'whop_product_id parameter is required' }, { status: 400 });
    }

    deleteMapping(productId);

    return NextResponse.json({ 
      success: true, 
      message: `Mapping for '${productId}' deleted` 
    });
  } catch (error) {
    console.error('[Admin/Mapping] DELETE error:', error);
    return NextResponse.json({ error: 'Failed to delete mapping' }, { status: 500 });
  }
}
