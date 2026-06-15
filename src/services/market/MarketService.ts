// Crop market prices (enrichment, online).

export interface MarketPrice {
  crop: string;
  market: string;
  pricePerUnit: number;
  unit: string;
  currency: string;
  asOf: string; // ISO
}

export interface MarketService {
  getPrices(crop: string, region?: string): Promise<MarketPrice[]>;
}
