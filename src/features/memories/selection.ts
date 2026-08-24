export function selectNextMemoryId(
  memoryIds: readonly string[],
  previousId: string | null,
  random: () => number = Math.random,
): string | null {
  if (memoryIds.length === 0) {
    return null;
  }

  const candidates = memoryIds.length > 1 ? memoryIds.filter((id) => id !== previousId) : memoryIds;
  const index = Math.min(Math.floor(random() * candidates.length), candidates.length - 1);

  return candidates[index] ?? null;
}
