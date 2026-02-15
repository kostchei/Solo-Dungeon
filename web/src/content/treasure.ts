export type Currency = 'gp' | 'pp'

export type CRBand = {
  minCr: number
  maxCr: number | null // null means "and up"
}

export type DiceExpr = {
  // Supports "NdM", optionally with "+K" or "-K" (e.g., "1d4-1").
  expr: string
  multiplier?: number // e.g. 10 for "2d8 * 10"
}

export type CurrencyRoll = {
  band: CRBand
  amount: DiceExpr
  currency: Currency
  average?: number
}

export type HoardRoll = {
  band: CRBand
  monetary: CurrencyRoll
  magicItemCount: DiceExpr
}

export const INDIVIDUAL_TREASURE_BY_CR: CurrencyRoll[] = [
  { band: { minCr: 0, maxCr: 4 }, amount: { expr: '3d6' }, currency: 'gp', average: 10 },
  { band: { minCr: 5, maxCr: 10 }, amount: { expr: '2d8', multiplier: 10 }, currency: 'gp', average: 90 },
  { band: { minCr: 11, maxCr: 16 }, amount: { expr: '2d10', multiplier: 10 }, currency: 'pp', average: 110 },
  { band: { minCr: 17, maxCr: null }, amount: { expr: '2d8', multiplier: 100 }, currency: 'pp', average: 900 },
]

export const HOARD_TREASURE_BY_CR: HoardRoll[] = [
  {
    band: { minCr: 0, maxCr: 4 },
    monetary: { band: { minCr: 0, maxCr: 4 }, amount: { expr: '2d4', multiplier: 100 }, currency: 'gp', average: 500 },
    magicItemCount: { expr: '1d4-1' },
  },
  {
    band: { minCr: 5, maxCr: 10 },
    monetary: {
      band: { minCr: 5, maxCr: 10 },
      amount: { expr: '8d10', multiplier: 100 },
      currency: 'gp',
      average: 4400,
    },
    magicItemCount: { expr: '1d3' },
  },
  {
    band: { minCr: 11, maxCr: 16 },
    monetary: {
      band: { minCr: 11, maxCr: 16 },
      amount: { expr: '8d8', multiplier: 1000 },
      currency: 'gp',
      average: 36000,
    },
    magicItemCount: { expr: '1d4' },
  },
  {
    band: { minCr: 17, maxCr: null },
    monetary: {
      band: { minCr: 17, maxCr: null },
      amount: { expr: '6d10', multiplier: 10000 },
      currency: 'gp',
      average: 330000,
    },
    magicItemCount: { expr: '1d6' },
  },
]

export type MagicItemRarity = 'common' | 'uncommon' | 'rare' | 'very_rare' | 'legendary'

export type MagicItemsAwardedRow = {
  minLevel: number
  maxLevel: number
  tier: 1 | 2 | 3 | 4
  common: number
  uncommon: number
  rare: number
  veryRare: number
  legendary: number
  all: number
}

export const MAGIC_ITEMS_AWARDED_BY_LEVEL: MagicItemsAwardedRow[] = [
  { minLevel: 1, maxLevel: 4, tier: 1, common: 6, uncommon: 4, rare: 1, veryRare: 0, legendary: 0, all: 11 },
  { minLevel: 5, maxLevel: 10, tier: 2, common: 10, uncommon: 17, rare: 6, veryRare: 1, legendary: 0, all: 34 },
  { minLevel: 11, maxLevel: 16, tier: 3, common: 3, uncommon: 7, rare: 11, veryRare: 7, legendary: 2, all: 30 },
  { minLevel: 17, maxLevel: 20, tier: 4, common: 0, uncommon: 0, rare: 5, veryRare: 11, legendary: 9, all: 25 },
]

