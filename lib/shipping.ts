// Auto-calculated Australian freight for the cart.
// Billable weight = max(actual kg, cubic weight) where cubic weight = L×W×H (cm) × 250 / 1,000,000.
// Zone rates are modelled on published Australian courier rates (Couriers Please / StarTrack Premium
// / Aramex 2024–2025 bulky e-bike freight) and rounded to a dollar. Change these numbers in one
// place — API, checkout, cart drawer and server-side re-pricing all read from here.

import { PRODUCTS } from '@/config/site';
import { SHOP } from '@/config/core';
import type { Product } from '@/config/site';

export type ShippingZone =
  | 'VIC_METRO'
  | 'VIC_REGIONAL'
  | 'NSW_ACT_METRO'
  | 'NSW_REGIONAL'
  | 'QLD_METRO'
  | 'QLD_REGIONAL'
  | 'SA_METRO'
  | 'SA_REGIONAL'
  | 'WA_METRO'
  | 'WA_REGIONAL'
  | 'TAS'
  | 'NT'
  | 'REMOTE';

interface ZoneRate {
  label: string;
  base: number;      // AUD base handling + pickup
  perKg: number;     // AUD per billable kg
  etaDays: [number, number];
  /** Minimum charge; larger items can't ship below this even if calculated lower. */
  min: number;
}

/** Zone rates for bulky freight. Metro ≈ Couriers Please Road Express; regional / remote ≈ StarTrack Premium. */
const ZONE_RATES: Record<ShippingZone, ZoneRate> = {
  VIC_METRO:       { label: 'Victoria Metro',           base: 18, perKg: 1.20, etaDays: [1, 2], min: 25 },
  VIC_REGIONAL:    { label: 'Victoria Regional',        base: 25, perKg: 1.80, etaDays: [2, 4], min: 35 },
  NSW_ACT_METRO:   { label: 'Sydney / Canberra Metro',  base: 35, perKg: 2.20, etaDays: [2, 3], min: 45 },
  NSW_REGIONAL:    { label: 'NSW / ACT Regional',       base: 45, perKg: 2.80, etaDays: [3, 5], min: 60 },
  QLD_METRO:       { label: 'Brisbane / Gold Coast',    base: 45, perKg: 2.40, etaDays: [3, 4], min: 55 },
  QLD_REGIONAL:    { label: 'QLD Regional',             base: 60, perKg: 3.20, etaDays: [4, 7], min: 75 },
  SA_METRO:        { label: 'Adelaide Metro',           base: 45, perKg: 2.40, etaDays: [3, 4], min: 55 },
  SA_REGIONAL:     { label: 'SA Regional',              base: 60, perKg: 3.20, etaDays: [4, 7], min: 75 },
  WA_METRO:        { label: 'Perth Metro',              base: 70, perKg: 3.60, etaDays: [5, 8], min: 95 },
  WA_REGIONAL:     { label: 'WA Regional',              base: 95, perKg: 5.00, etaDays: [7, 12], min: 140 },
  TAS:             { label: 'Tasmania',                 base: 60, perKg: 3.00, etaDays: [4, 7], min: 85 },
  NT:              { label: 'Northern Territory',       base: 95, perKg: 5.50, etaDays: [6, 10], min: 150 },
  REMOTE:          { label: 'Remote / Outback',         base: 120, perKg: 7.00, etaDays: [7, 14], min: 200 },
};

/** Free-shipping covered zones. Over the subtotal threshold we absorb the standard rate in these zones only;
 *  WA / TAS / NT / Remote still carry a reduced surcharge because they cost multiples of the metro rate. */
const FREE_SHIPPING_FULL = new Set<ShippingZone>([
  'VIC_METRO', 'VIC_REGIONAL',
  'NSW_ACT_METRO', 'NSW_REGIONAL',
  'QLD_METRO', 'QLD_REGIONAL',
  'SA_METRO', 'SA_REGIONAL',
]);

/** Over the free-shipping threshold, remote zones still charge this fixed uplift (AUD) above metro cost. */
const REMOTE_UPLIFT: Partial<Record<ShippingZone, number>> = {
  WA_METRO: 45,
  WA_REGIONAL: 95,
  TAS: 35,
  NT: 95,
  REMOTE: 140,
};

export function postcodeToZone(rawPostcode: string, stateHint?: string): ShippingZone {
  const pc = (rawPostcode || '').trim().replace(/\D/g, '').padStart(4, '0');
  const n = Number(pc);
  if (!Number.isFinite(n) || n < 200 || n > 9999) {
    // Fall back on the state picker if the postcode is unparseable.
    switch ((stateHint || '').toUpperCase()) {
      case 'NSW': case 'ACT': return 'NSW_ACT_METRO';
      case 'QLD': return 'QLD_METRO';
      case 'SA': return 'SA_METRO';
      case 'WA': return 'WA_METRO';
      case 'TAS': return 'TAS';
      case 'NT': return 'NT';
      default: return 'VIC_METRO';
    }
  }

  // NT (0800–0899 Darwin, 0900–0999 Alice Springs & remote)
  if (n >= 800 && n <= 899) return 'NT';
  if (n >= 900 && n <= 999) return 'REMOTE';

  // ACT (2600–2639, 2900–2920)
  if ((n >= 2600 && n <= 2639) || (n >= 2900 && n <= 2920)) return 'NSW_ACT_METRO';

  // NSW
  if (n >= 1000 && n <= 2599) {
    // Sydney metro: 1000–2249, 2555–2574, 2740–2786
    if (n <= 2249 || (n >= 2555 && n <= 2574)) return 'NSW_ACT_METRO';
    return 'NSW_REGIONAL';
  }
  if (n >= 2640 && n <= 2899) return 'NSW_REGIONAL';
  if (n >= 2921 && n <= 2999) return 'NSW_REGIONAL';

  // VIC (3000–3999, 8000–8999 PO Box)
  if ((n >= 3000 && n <= 3999) || (n >= 8000 && n <= 8999)) {
    // Melbourne metro approx: 3000–3207, 3335, 3337, 3338, 3340, 3427, 3429, 3750–3810, 3910–3920, 3930–3944, 3975–3980, 8000–8999
    if (n <= 3207) return 'VIC_METRO';
    if ([3335, 3337, 3338, 3340, 3427, 3429].includes(n)) return 'VIC_METRO';
    if (n >= 3750 && n <= 3810) return 'VIC_METRO';
    if (n >= 3910 && n <= 3920) return 'VIC_METRO';
    if (n >= 3930 && n <= 3944) return 'VIC_METRO';
    if (n >= 3975 && n <= 3980) return 'VIC_METRO';
    if (n >= 8000 && n <= 8999) return 'VIC_METRO';
    return 'VIC_REGIONAL';
  }

  // QLD (4000–4999, 9000–9999 PO Box)
  if ((n >= 4000 && n <= 4999) || (n >= 9000 && n <= 9999)) {
    // Brisbane/Gold Coast/Logan/Ipswich metro approx: 4000–4209, 4300–4305, 4500–4519, 9000–9999
    if (n <= 4209) return 'QLD_METRO';
    if (n >= 4300 && n <= 4305) return 'QLD_METRO';
    if (n >= 4500 && n <= 4519) return 'QLD_METRO';
    if (n >= 9000 && n <= 9999) return 'QLD_METRO';
    return 'QLD_REGIONAL';
  }

  // SA (5000–5999)
  if (n >= 5000 && n <= 5999) {
    if (n <= 5199) return 'SA_METRO';
    return 'SA_REGIONAL';
  }

  // WA (6000–6999) — Perth metro approx 6000–6199, 6800–6999 PO; Kalgoorlie/Broome/Pilbara remote
  if (n >= 6000 && n <= 6999) {
    if (n >= 6700 && n <= 6799) return 'REMOTE';  // Kimberley / Pilbara
    if (n >= 6600 && n <= 6699) return 'WA_REGIONAL'; // Mid-West
    if (n <= 6199) return 'WA_METRO';
    if (n >= 6800) return 'WA_METRO'; // Perth PO boxes
    return 'WA_REGIONAL';
  }

  // TAS (7000–7999)
  if (n >= 7000 && n <= 7999) return 'TAS';

  return 'VIC_METRO';
}

export interface ShippableItem {
  slug: string;
  quantity: number;
}

interface PackageMetrics {
  weightKg: number;
  /** cm */
  length: number;
  width: number;
  height: number;
}

const CATEGORY_DEFAULTS: Record<string, PackageMetrics> = {
  'electric-bikes':         { weightKg: 25, length: 150, width: 30, height: 85 },
  'electric-scooters':      { weightKg: 18, length: 120, width: 30, height: 60 },
  'electric-skateboards':   { weightKg: 8,  length: 100, width: 30, height: 25 },
  'self-balancing-ev':      { weightKg: 12, length: 70,  width: 30, height: 30 },
  'kids-off-road-ev':       { weightKg: 15, length: 120, width: 30, height: 70 },
  'mobility-scooters':      { weightKg: 28, length: 110, width: 60, height: 80 },
  'batteries-parts-kits':   { weightKg: 4,  length: 40,  width: 25, height: 20 },
  'safety-security-carry':  { weightKg: 2,  length: 35,  width: 25, height: 15 },
};
const FALLBACK: PackageMetrics = { weightKg: 20, length: 120, width: 40, height: 70 };

function parseKg(raw: unknown): number | null {
  if (typeof raw !== 'string') return null;
  const m = raw.match(/([\d.]+)\s*kg/i);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function productMetrics(p: Product): PackageMetrics {
  const spec = (p.specs || {}) as Record<string, unknown>;
  const weight = parseKg(spec.weight) ?? CATEGORY_DEFAULTS[p.category]?.weightKg ?? FALLBACK.weightKg;
  const dims = CATEGORY_DEFAULTS[p.category] ?? FALLBACK;
  // Pad the shipping box 20% over bare product weight to cover packaging.
  return {
    weightKg: Math.round(weight * 1.2 * 10) / 10,
    length: dims.length,
    width: dims.width,
    height: dims.height,
  };
}

const BY_SLUG = new Map(PRODUCTS.map((p) => [p.slug, p]));

export interface FreightQuote {
  zone: ShippingZone;
  zoneLabel: string;
  shipping: number;
  billableWeightKg: number;
  actualWeightKg: number;
  cubicWeightKg: number;
  etaBusinessDays: [number, number];
  freeShippingApplied: boolean;
  reducedRemoteSurcharge: boolean;
  /** When the customer hasn't entered a postcode yet, callers should treat this as an estimate from Brunswick metro. */
  estimated: boolean;
}

export function quoteFreight(
  items: ShippableItem[],
  subtotal: number,
  postcode?: string,
  stateHint?: string,
): FreightQuote {
  const hasPostcode = /^\d{4}$/.test((postcode || '').trim());
  const zone = hasPostcode ? postcodeToZone(postcode!, stateHint) : 'VIC_METRO';
  const rate = ZONE_RATES[zone];

  let actualKg = 0;
  let cubicKg = 0;
  for (const it of items) {
    const p = BY_SLUG.get(it.slug);
    if (!p) continue;
    const qty = Math.max(0, Math.floor(it.quantity || 0));
    const m = productMetrics(p);
    actualKg += m.weightKg * qty;
    // Each box ships on its own; cubic adds linearly per unit.
    cubicKg += (m.length * m.width * m.height * 250) / 1_000_000 * qty;
  }
  actualKg = Math.round(actualKg * 10) / 10;
  cubicKg = Math.round(cubicKg * 10) / 10;
  const billable = Math.max(actualKg, cubicKg);

  const rawCost = rate.base + billable * rate.perKg;
  let shipping = Math.max(rate.min, Math.round(rawCost));

  const qualifiesForFree = subtotal >= SHOP.freeShippingThreshold;
  let freeApplied = false;
  let reducedRemote = false;
  if (qualifiesForFree) {
    if (FREE_SHIPPING_FULL.has(zone)) {
      shipping = 0;
      freeApplied = true;
    } else if (REMOTE_UPLIFT[zone] != null) {
      shipping = REMOTE_UPLIFT[zone]!;
      reducedRemote = true;
    }
  }

  return {
    zone,
    zoneLabel: rate.label,
    shipping,
    billableWeightKg: Math.round(billable * 10) / 10,
    actualWeightKg: actualKg,
    cubicWeightKg: cubicKg,
    etaBusinessDays: rate.etaDays,
    freeShippingApplied: freeApplied,
    reducedRemoteSurcharge: reducedRemote,
    estimated: !hasPostcode,
  };
}
