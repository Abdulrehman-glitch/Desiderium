export function createPoetryOrder(
  poemIds: readonly string[],
  previousId: string | null,
  random: () => number = Math.random,
): string[] {
  const order = [...poemIds];

  for (let index = order.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.min(Math.floor(random() * (index + 1)), index);
    const current = order[index];
    const replacement = order[swapIndex];
    if (current !== undefined && replacement !== undefined) {
      order[index] = replacement;
      order[swapIndex] = current;
    }
  }

  if (order.length > 1 && order[0] === previousId) {
    const alternativeIndex = order.findIndex((id) => id !== previousId);
    const [alternative] = order.splice(alternativeIndex, 1);
    if (alternative !== undefined) {
      order.unshift(alternative);
    }
  }

  return order;
}
