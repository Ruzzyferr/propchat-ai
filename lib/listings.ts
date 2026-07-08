import listingsData from "@/data/listings.json";

export interface Listing {
  id: number;
  title: string;
  neighborhood: string;
  city: string;
  price: number;
  beds: number;
  baths: number;
  sqm: number;
  features: string[];
  description: string;
  emoji: string;
  palette: [string, string];
}

export const listings = listingsData as unknown as Listing[];

export function getListingById(id: number): Listing | undefined {
  return listings.find((l) => l.id === id);
}

export function formatPrice(price: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(price);
}
