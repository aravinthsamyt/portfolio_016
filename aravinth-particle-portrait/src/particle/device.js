export function getBudget(width) {
  const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  const base = width < 700 ? 9000 : 18000;
  return Math.round(weak ? base * 0.55 : base);
}
