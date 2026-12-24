export function titleCaseValue(value: string): string {
  const normalized = value.replace(/_/g, " ");
  if (normalized !== normalized.toLocaleUpperCase()) return normalized;

  return normalized
    .toLocaleLowerCase()
    .replace(
      /(^|[\s/(-])(\p{L})/gu,
      (_, separator: string, letter: string) =>
        `${separator}${letter.toLocaleUpperCase()}`,
    );
}
