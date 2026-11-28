import { NextRequest, NextResponse } from 'next/server';
import { quoteFreight, type ShippableItem } from '@/lib/shipping';
import { PRODUCTS } from '@/config/site';

const BY_SLUG = new Map(PRODUCTS.map((p) => [p.slug, p]));

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawItems = Array.isArray(body?.items) ? body.items : [];
    if (rawItems.length === 0 || rawItems.length > 50) {
      return NextResponse.json({ success: false, message: 'Cart is empty.' }, { status: 400 });
    }

    const items: ShippableItem[] = [];
    let subtotal = 0;
    for (const raw of rawItems) {
      const slug = typeof raw?.slug === 'string' ? raw.slug : '';
      const qty = Math.min(20, Math.max(1, Math.floor(Number(raw?.quantity) || 0)));
      const p = BY_SLUG.get(slug);
      if (!p) continue;
      items.push({ slug, quantity: qty });
      subtotal += p.price * qty;
    }
    if (items.length === 0) {
      return NextResponse.json({ success: false, message: 'No valid items in cart.' }, { status: 400 });
    }

    const postcode = typeof body?.postcode === 'string' ? body.postcode : '';
    const state = typeof body?.state === 'string' ? body.state : '';
    const quote = quoteFreight(items, subtotal, postcode, state);

    return NextResponse.json({ success: true, quote });
  } catch {
    return NextResponse.json({ success: false, message: 'Invalid request.' }, { status: 400 });
  }
}
