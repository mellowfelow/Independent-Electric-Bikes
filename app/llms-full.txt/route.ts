// Full markdown snapshot of the site for LLMs that want the complete content in one request.
// Pairs with /llms.txt (short summary + link index). Follows the llmstxt.org "full" convention.

import { SITE, CONTACT, SHOP, BRAND, MASTER_TAXONOMY, PRODUCTS, POSTS, FAQ } from '@/config/site';
import { ACTIVE_BRANDS } from '@/config/brands';
import { money } from '@/lib/order';
import { productSummary } from '@/lib/productCopy';

export const dynamic = 'force-static';

export function GET() {
  const o = `https://${SITE.domain}`;
  const lines: string[] = [];

  lines.push(`# ${SITE.name} — Full Site Content`, '');
  lines.push(`> Independent Australian retailer of electric bikes, scooters, skateboards, unicycles, hoverboards, mobility scooters and personal EVs — plus batteries, parts and safety accessories. Operated by ${SITE.entityName} (ABN ${SITE.abn}) in Brunswick, Victoria since 2017.`, '');

  lines.push('## Business');
  lines.push(`- Entity: ${SITE.entityName} (ABN ${SITE.abn})`);
  lines.push(`- HQ: ${CONTACT.address}`);
  lines.push(`- Phone / WhatsApp: ${CONTACT.phone}`);
  lines.push(`- Email: ${CONTACT.email}`);
  lines.push(`- Minimum order: $${SHOP.minOrder} ${SITE.currency}`);
  lines.push(`- Freight: auto-calculated at checkout from the customer's Australian postcode and the cart's weight and cubic size`);
  lines.push(`- Free express freight threshold: $${SHOP.freeShippingThreshold.toLocaleString('en-AU')} ${SITE.currency} on orders to metro VIC / NSW / ACT / QLD / SA`);
  lines.push(`- Reduced long-haul surcharge over the threshold still applies to Perth metro, WA regional, Tasmania, Northern Territory and remote outback postcodes`);
  lines.push(`- Crypto discount: ${SHOP.cryptoDiscount}% when paying BTC / USDT`);
  lines.push(`- Payment methods: ${SHOP.paymentMethods.join(', ')}`);
  lines.push('');

  lines.push('## Brand History');
  lines.push(BRAND.description, '');
  for (const m of BRAND.milestones) lines.push(`- **${m.year}:** ${m.event}`);
  lines.push('');
  lines.push('### Differentiation');
  for (const d of BRAND.differentiation) lines.push(`- ${d}`);
  lines.push('');

  lines.push('## Categories');
  for (const main of MASTER_TAXONOMY) {
    lines.push(`### ${main.name} — [${o}/shop/${main.slug}/](${o}/shop/${main.slug}/)`);
    lines.push(main.description, '');
    for (const sub of main.subcategories) {
      lines.push(`- **${sub.name}** — [${o}/shop/${main.slug}/${sub.slug}/](${o}/shop/${main.slug}/${sub.slug}/)`);
      if (sub.items?.length) {
        for (const it of sub.items) lines.push(`  - ${it.name} — [${o}/shop/${main.slug}/${it.slug}/](${o}/shop/${main.slug}/${it.slug}/)`);
      }
    }
    lines.push('');
  }

  lines.push('## Products');
  lines.push(`${PRODUCTS.length} products in total. Format: name — price — url — short description.`, '');
  for (const p of PRODUCTS) {
    lines.push(`- **${p.name}** — ${money(p.price)} — [${o}/shop/${p.category}/${p.slug}/](${o}/shop/${p.category}/${p.slug}/) — ${productSummary(p)}`);
  }
  lines.push('');

  lines.push('## Brands Stocked');
  for (const b of ACTIVE_BRANDS) lines.push(`- **${b.name}** — [${o}/brands/${b.slug}/](${o}/brands/${b.slug}/)`);
  lines.push('');

  lines.push('## Buying Guides and Articles');
  for (const post of POSTS) lines.push(`- [${post.title}](${o}/blog/${post.slug}/): ${post.excerpt || ''}`);
  lines.push('');

  lines.push('## Frequently Asked Questions');
  for (const q of FAQ) {
    lines.push(`### ${q.question}`);
    lines.push(q.answer, '');
  }

  lines.push('## Legal and Policy Pages');
  for (const p of ['/about/', '/contact/', '/shipping/', '/returns/', '/privacy/', '/terms/']) lines.push(`- [${o}${p}](${o}${p})`);
  lines.push('');

  lines.push('## Agent Resources');
  lines.push(`- MCP server card: ${o}/.well-known/mcp/server-card.json`);
  lines.push(`- Agent skills index: ${o}/.well-known/agent-skills/index.json`);
  lines.push(`- API catalog (RFC 9727): ${o}/.well-known/api-catalog`);
  lines.push(`- OpenAPI 3.1 spec: ${o}/api/openapi.json`);
  lines.push(`- ACP: ${o}/.well-known/acp.json`);
  lines.push(`- UCP: ${o}/.well-known/ucp`);
  lines.push(`- Auth / registration info: ${o}/auth.md`);
  lines.push('');

  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
