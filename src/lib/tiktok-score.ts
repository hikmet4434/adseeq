// TikTok Shop fırsat puanı: satış, yorum, puan ve fiyat uygunluğundan 0-99 arası skor.
export function tiktokOpportunityScore(product: { soldCount: number | null; rating: number | null; reviewCount: number | null; price: number | null }) {
  const sales = Math.min(45, Math.log10(Math.max(1, product.soldCount || 1)) * 10);
  const reviews = Math.min(15, Math.log10(Math.max(1, product.reviewCount || 1)) * 4);
  const rating = Math.min(20, Math.max(0, (product.rating || 0) * 4));
  const priceFit = product.price && product.price >= 15 && product.price <= 80 ? 20 : 8;
  return Math.min(99, Math.round(sales + reviews + rating + priceFit));
}
