export function refreshCustomShopsOnly<T extends { customShops?: unknown }>(
  current: T,
  next: { customShops?: T["customShops"] },
): T {
  return {
    ...current,
    customShops: next.customShops ?? [],
  };
}
