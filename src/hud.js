const numberFormat = new Intl.NumberFormat('en-US');

export function formatScore(value) {
  return numberFormat.format(Math.max(0, Math.round(Number(value) || 0)));
}
