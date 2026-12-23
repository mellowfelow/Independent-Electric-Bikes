import { SITE } from '@/config/site';

const CHILD_SITEMAPS = ['pages', 'categories', 'products', 'brands', 'blog'];

export function GET() {
  const base = `https://${SITE.domain}`;
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...CHILD_SITEMAPS.map(
      (id) => `  <sitemap><loc>${base}/sitemap/${id}.xml</loc></sitemap>`,
    ),
    '</sitemapindex>',
  ].join('\n');

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600, s-maxage=86400' },
  });
}
