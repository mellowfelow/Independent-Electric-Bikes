import { NextResponse } from 'next/server';
import { PRODUCTS, CATEGORIES, SHOP, SITE } from '@/config/site';

export async function GET() {
  return NextResponse.json(
    {
      catalog: CATEGORIES.map((c) => ({
        ...c,
        url: `https://${SITE.domain}/shop/${c.slug}/`,
        products: PRODUCTS.filter((p) => p.category === c.slug).map((p) => ({
          slug: p.slug,
          name: p.name,
          price: p.price,
          currency: SITE.currency,
          url: `https://${SITE.domain}/shop/${p.category}/${p.slug}/`,
        })),
      })),
      currency: SITE.currency,
      minimumOrder: SHOP.minOrder,
      freeShippingThreshold: SHOP.freeShippingThreshold,
      shipping: {
        model: 'postcode-weight',
        description: 'Freight is auto-calculated at checkout from the Australian destination postcode and the cart items\' weight and cubic size.',
        quoteEndpoint: `https://${SITE.domain}/api/shipping/quote`,
        freeShippingZones: ['VIC_METRO', 'VIC_REGIONAL', 'NSW_ACT_METRO', 'NSW_REGIONAL', 'QLD_METRO', 'QLD_REGIONAL', 'SA_METRO', 'SA_REGIONAL'],
        reducedSurchargeZones: ['WA_METRO', 'WA_REGIONAL', 'TAS', 'NT', 'REMOTE'],
      },
      paymentMethods: SHOP.paymentMethods,
    },
    {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=300',
      },
    }
  );
}
