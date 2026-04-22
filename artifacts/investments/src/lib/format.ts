export function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
    currencyDisplay: 'narrowSymbol',
  }).format(value);
}

export function formatCompactZar(value: number) {
  if (Math.abs(value) >= 1_000_000) return `R${(value / 1_000_000).toFixed(2)}m`;
  if (Math.abs(value) >= 1_000) return `R${(value / 1_000).toFixed(1)}k`;
  return `R${value.toFixed(0)}`;
}

export function formatPercent(value: number) {
  return new Intl.NumberFormat('en-ZA', {
    style: 'percent',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value / 100);
}

export function formatDate(dateString: string) {
  return new Intl.DateTimeFormat('en-ZA', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(new Date(dateString));
}
