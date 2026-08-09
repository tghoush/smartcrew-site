export function responseDelayMs(randomValue = Math.random()): number {
  const bounded = Math.min(1, Math.max(0, randomValue));
  return Math.floor(1000 + bounded * 1000);
}
