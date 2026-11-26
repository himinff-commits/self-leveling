// Bounded enumeration for a small daily pantry. Each candidate is an entered serving.
export function optimize(foods, budget, kcal, protein) {
  const eligible = foods.filter(
    (f) => f.halal && Number.isFinite(f.price) && f.price >= 0,
  );
  let best = { items: [], cost: 0, protein: 0, kcal: 0, score: 2 };
  function visit(i, items, cost, p, k, q, bread) {
    const score = Math.max(0, 1 - p / protein) + Math.max(0, 1 - k / kcal);
    if (score < best.score || (score === best.score && cost < best.cost))
      best = { items: items.slice(), cost, protein: p, kcal: k, score };
    if (i === eligible.length || score === 0) return;
    const f = eligible[i];
    for (let n = 0; n <= f.max; n++) {
      const nextCost = cost + n * f.price;
      if (
        nextCost > budget + 1e-8 ||
        q + n * f.quota > 5 ||
        bread + n * f.bread > 3
      )
        break;
      if (n) items.push({ name: f.name, n });
      visit(
        i + 1,
        items,
        nextCost,
        p + n * f.protein,
        k + n * f.kcal,
        q + n * f.quota,
        bread + n * f.bread,
      );
      if (n) items.pop();
    }
  }
  visit(0, [], 0, 0, 0, 0, 0);
  return {
    ...best,
    shortProtein: Math.max(0, protein - best.protein),
    shortKcal: Math.max(0, kcal - best.kcal),
  };
}
