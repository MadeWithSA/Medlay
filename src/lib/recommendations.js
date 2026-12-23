/**
 * Smart styling recommendation engine:
 * 1) Explicit `related_ids` (configured in seed or Supabase Admin) come FIRST
 *    — e.g., Mafia Noir red ruby earrings explicitly recommend Diamond Brass Knuckles!
 * 2) Same-collection complementary types (so opening earrings suggests knuckles/chain/ring/brooch)
 * 3) Shared stone/style tags
 */
export function getStylePairRecommendations(product, allProducts, limit = 4) {
  if (!product || !Array.isArray(allProducts)) return [];
  const byId = new Map(allProducts.map((p) => [p.id, p]));
  const result = [];
  const seen = new Set([product.id]);

  // 1) Explicit curated IDs
  for (const rid of product.related_ids || []) {
    const match = byId.get(rid);
    if (match && !seen.has(match.id)) {
      result.push(match);
      seen.add(match.id);
    }
    if (result.length >= limit) return result;
  }

  // 2) Same collection + complementary piece type
  const candidates = allProducts
    .filter((p) => !seen.has(p.id) && p.in_stock !== false)
    .map((p) => {
      let score = 0;
      if (p.collection_slug === product.collection_slug) score += 10;
      if (p.type !== product.type) score += 4;
      const pTags = new Set(p.tags || []);
      for (const t of product.tags || []) {
        if (pTags.has(t)) score += 2.5;
      }
      if (p.bestseller) score += 1;
      return { p, score };
    })
    .sort((a, b) => b.score - a.score);

  for (const c of candidates) {
    result.push(c.p);
    seen.add(c.p.id);
    if (result.length >= limit) break;
  }
  return result;
}

/**
 * Cross-collection similarity (by stone, shape/type, and tags)
 */
export function getSimilarAcrossCollections(product, allProducts, excludeIds = [], limit = 4) {
  if (!product || !Array.isArray(allProducts)) return [];
  const skip = new Set([product.id, ...excludeIds]);
  const pStones = new Set((product.stones || []).map((s) => s.toLowerCase()));
  const pTags = new Set((product.tags || []).map((t) => t.toLowerCase()));

  return allProducts
    .filter((p) => !skip.has(p.id) && p.in_stock !== false)
    .map((p) => {
      let score = 0;
      if (p.collection_slug !== product.collection_slug) score += 3;
      if (p.type === product.type) score += 5;
      for (const st of p.stones || []) {
        if (pStones.has(st.toLowerCase())) score += 4;
      }
      for (const tg of p.tags || []) {
        if (pTags.has(tg.toLowerCase())) score += 2;
      }
      return { p, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.p);
}
