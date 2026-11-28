export type SearchParam = string | string[] | undefined;

export function firstSearchParam(value: SearchParam): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export function parsePageParam(value: SearchParam, maximum = 500): number {
  const raw = firstSearchParam(value);
  if (!/^\d+$/.test(raw)) return 1;

  const page = Number(raw);
  if (!Number.isSafeInteger(page) || page < 1) return 1;
  return Math.min(page, maximum);
}

/** Page links to show: first, last, and the pages around the current one, with gaps marked. */
export function pageItems(current: number, total: number): Array<number | "gap"> {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const visible = [...new Set([1, total, current - 1, current, current + 1])]
    .filter((page) => page >= 1 && page <= total)
    .sort((left, right) => left - right);
  return visible.flatMap((page, index) => (index > 0 && page - visible[index - 1] > 1 ? ["gap" as const, page] : [page]));
}
