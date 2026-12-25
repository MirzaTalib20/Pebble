export interface PricingTier {
  id: string
  name: string
  price: string
  altPrice?: string
  cadence: string
  description: string
  highlighted: boolean
  badge?: string
  cta: string
  features: string[]
}

export const PRICING_TIERS: PricingTier[] = [
  {
    id: 'free',
    name: 'Free',
    price: '$0',
    altPrice: '₹0',
    cadence: 'Free forever',
    description: 'Everything you need for fast, local-first clipboard history on Windows.',
    highlighted: false,
    cta: 'Download Free',
    features: [
      'Up to 50 clipboard history items',
      'Basic color swatches (HEX & RGB)',
      'Single unified Files column',
      'Always-on API key & secret filter',
      'Fuzzy search, List & Grid views',
      'Link tracking cleaner'
    ]
  },
  {
    id: 'premium',
    name: 'Premium',
    price: '$6.99',
    cadence: 'One-time payment · Lifetime license',
    description: 'Unlock all six columns, power-user tools, and the full privacy suite with no subscription.',
    highlighted: true,
    badge: 'Most Popular',
    cta: 'Start 30-Day Free Trial',
    features: [
      'Up to 200 clipboard history items',
      'Dedicated Code (50+ langs, 30+ themes) & Media columns',
      'All 20+ color formats (OKLCH, Lab, CMYK, Display P3…)',
      'Password-manager clipboard filtering',
      'Unlimited pinned items (never auto-deleted)',
      'Excluded apps & excluded URLs',
      '100% offline license key verification'
    ]
  }
]
