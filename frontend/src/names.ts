export const NAME_SUMMARY_LIMIT = 10;

export function summarizeNames(names: string[]): string {
  const shown = names.slice(0, NAME_SUMMARY_LIMIT);
  const remaining = names.length - shown.length;
  if (remaining) return `${shown.join(", ")} and ${remaining} ${remaining === 1 ? "other" : "others"}`;
  if (shown.length <= 1) return shown[0] ?? "";
  if (shown.length === 2) return shown.join(" and ");
  return `${shown.slice(0, -1).join(", ")} and ${shown.at(-1)}`;
}
