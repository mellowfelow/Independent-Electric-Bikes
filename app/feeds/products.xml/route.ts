import { PRODUCTS } from '@/config/site';
import { SITE, CONTACT, SHOP } from '@/config/core';
import { MASTER_TAXONOMY } from '@/config/taxonomy';

const DOMAIN = `https://${SITE.domain}`;

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function googleProductCategory(p: (typeof PRODUCTS)[number]): string {
  const cat = p.category;
  if (cat === 'electric-bikes') return 'Vehicles &amp; Parts &gt; Vehicles &gt; Bicycles &gt; Electric Bicycles';
  if (cat === 'electric-scooters') return 'Vehicles &amp; Parts &gt; Vehicles &gt; Scooters';
  if (cat === 'electric-skateboards') return 'Sporting Goods &gt; Outdoor Recreation &gt; Skateboarding &gt; Skateboards';
  if (cat === 'self-balancing-vehicles') return 'Vehicles &amp; Parts &gt; Vehicles';
  if (cat === 'kids-electric-vehicles') return 'Vehicles &amp; Parts &gt; Vehicles';
  if (cat === 'electric-mobility') return 'Vehicles &amp; Parts &gt; Vehicles';
  if (cat === 'parts-accessories') return 'Vehicles &amp; Parts &gt; Vehicle Parts &amp; Accessories';
  return 'Vehicles &amp; Parts &gt; Vehicles';
}

function productType(p: (typeof PRODUCTS)[number]): string {
  const main = MASTER_TAXONOMY.find((m) => m.slug === p.category);
  const sub = main?.subcategories.find(
    (s) => s.slug === p.subcategory || s.items?.some((i) => i.slug === p.subcategory),
  );
  const parts = [main?.name, sub?.name].filter(Boolean);
  return parts.length ? escapeXml(parts.join(' > ')) : 'Electric Vehicles';
}

function imageUrl(p: (typeof PRODUCTS)[number]): string {
  const img = p.images[0];
  if (!img) return `${DOMAIN}/images/product-placeholder.svg`;
  if (img.startsWith('http')) return img;
  return `${DOMAIN}${img}`;
}

function priceValidUntil(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().split('T')[0];
}

export async function GET() {
  const validUntil = priceValidUntil();

  const items = PRODUCTS.map((p) => {
    const link = `${DOMAIN}/shop/${p.category}/${p.subcategory ? p.subcategory + '/' : ''}${p.slug}/`;
    const img = imageUrl(p);

    return `    <item>
      <g:id>${escapeXml(p.slug.slice(0, 50))}</g:id>
      <title>${escapeXml(p.name)}</title>
      <description>${escapeXml(p.shortDescription || p.description)}</description>
      <link>${link}</link>
      <g:image_link>${escapeXml(img)}</g:image_link>
      <g:availability>in_stock</g:availability>
      <g:price>${p.price.toFixed(2)} AUD</g:price>
      <g:condition>new</g:condition>
      <g:brand>${escapeXml(p.name.split(' ').slice(0, p.name.split(' ').length > 2 ? 2 : 1).join(' '))}</g:brand>
      <g:google_product_category>${googleProductCategory(p)}</g:google_product_category>
      <g:product_type>${productType(p)}</g:product_type>
      <g:identifier_exists>no</g:identifier_exists>
      <g:shipping>
        <g:country>AU</g:country>
        <g:price>${p.price >= SHOP.freeShippingThreshold ? '0.00' : SHOP.shippingFee.toFixed(2)} AUD</g:price>
        <g:min_handling_time>1</g:min_handling_time>
        <g:max_handling_time>2</g:max_handling_time>
        <g:min_transit_time>2</g:min_transit_time>
        <g:max_transit_time>10</g:max_transit_time>
      </g:shipping>
      <g:sale_price_effective_date>${new Date().toISOString().split('T')[0]}/${validUntil}</g:sale_price_effective_date>
    </item>`;
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${escapeXml(SITE.name)}</title>
    <link>${DOMAIN}</link>
    <description>${escapeXml(SITE.tagline)}</description>
${items.join('\n')}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}
