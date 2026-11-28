// OpenAPI 3.1 description of the public read-only JSON API.
// Agents use it for structured discovery; a link is added to api-catalog + llms.txt.
// Served as a Next route so SITE.domain stays the single source of truth.

import { NextResponse } from 'next/server';
import { SITE, CONTACT, SHOP, MASTER_TAXONOMY } from '@/config/site';

export const dynamic = 'force-static';

export function GET() {
  const base = `https://${SITE.domain}`;
  const spec = {
    openapi: '3.1.0',
    info: {
      title: `${SITE.name} Public API`,
      version: '1.0.0',
      description:
        'Read-only JSON API over the catalogue, categories and search. Intended for agents; a human completes the order. No authentication required. Prices in AUD.',
      contact: { name: SITE.name, email: CONTACT.email, url: `${base}/contact/` },
      license: { name: 'Public read access', url: `${base}/terms/` },
    },
    servers: [{ url: base, description: 'Production' }],
    tags: [
      { name: 'catalog', description: 'Browse products' },
      { name: 'taxonomy', description: 'Browse categories' },
      { name: 'search', description: 'Keyword search over products and posts' },
    ],
    paths: {
      '/api/products/': {
        get: {
          tags: ['catalog'],
          summary: 'List products',
          parameters: [
            { name: 'category', in: 'query', schema: { type: 'string', enum: MASTER_TAXONOMY.map((m) => m.slug) } },
            { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Keyword match on name / short description' },
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 500 } },
          ],
          responses: { '200': { description: 'OK', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Product' } } } } } },
        },
      },
      '/api/products/{slug}/': {
        get: {
          tags: ['catalog'],
          summary: 'Get one product by slug',
          parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            '200': { description: 'OK', content: { 'application/json': { schema: { $ref: '#/components/schemas/Product' } } } },
            '404': { description: 'Unknown slug' },
          },
        },
      },
      '/api/categories/': {
        get: {
          tags: ['taxonomy'],
          summary: 'List all shop categories with counts',
          responses: { '200': { description: 'OK', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Category' } } } } } },
        },
      },
      '/api/search/': {
        get: {
          tags: ['search'],
          summary: 'Keyword search across products and posts',
          parameters: [{ name: 'q', in: 'query', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'OK', content: { 'application/json': { schema: { $ref: '#/components/schemas/SearchResult' } } } } },
        },
      },
      '/api/mcp/': {
        post: {
          tags: ['catalog'],
          summary: 'MCP server endpoint (Streamable HTTP, JSON-RPC 2.0)',
          description: 'JSON-RPC 2.0 over HTTP. Supports `initialize`, `tools/list`, `tools/call`. See server-card for the tool list.',
          responses: { '200': { description: 'JSON-RPC response' } },
        },
      },
    },
    components: {
      schemas: {
        Product: {
          type: 'object',
          required: ['slug', 'name', 'price', 'category', 'url'],
          properties: {
            slug: { type: 'string' },
            name: { type: 'string' },
            price: { type: 'number', format: 'float' },
            currency: { type: 'string', enum: ['AUD'] },
            category: { type: 'string' },
            subcategory: { type: 'string' },
            shortDescription: { type: 'string' },
            description: { type: 'string' },
            url: { type: 'string', format: 'uri' },
            images: { type: 'array', items: { type: 'string' } },
            badge: { type: 'string' },
            featured: { type: 'boolean' },
          },
        },
        Category: {
          type: 'object',
          required: ['slug', 'name'],
          properties: {
            slug: { type: 'string' },
            name: { type: 'string' },
            description: { type: 'string' },
            productCount: { type: 'integer' },
            url: { type: 'string', format: 'uri' },
          },
        },
        SearchResult: {
          type: 'object',
          properties: {
            products: { type: 'array', items: { $ref: '#/components/schemas/Product' } },
            posts: { type: 'array', items: { type: 'object' } },
          },
        },
      },
    },
    'x-commerce': {
      ordering: 'human-assisted',
      currency: SITE.currency,
      minimumOrderAUD: SHOP.minOrder,
      freeShippingThresholdAUD: SHOP.freeShippingThreshold,
      shipping: {
        model: 'postcode-weight',
        quoteEndpoint: '/api/shipping/quote',
        description: 'Freight auto-calculated from Australian postcode + cart weight/cubic size. Free in metro VIC/NSW/ACT/QLD/SA over the threshold; reduced surcharge in WA/TAS/NT/Remote.',
      },
      paymentMethods: SHOP.paymentMethods,
      contact: { whatsapp: `+${CONTACT.whatsapp}`, email: CONTACT.email },
    },
  };
  return NextResponse.json(spec, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}
