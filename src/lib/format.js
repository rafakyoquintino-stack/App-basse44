export function formatPrice(cents) {
  const value = (Number(cents) || 0) / 100;
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function formatPercent(value) {
  return `${Math.min(100, Math.max(0, Math.round(Number(value) || 0)))}%`;
}