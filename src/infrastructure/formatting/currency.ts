const PESOS = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatPesosBalance = (value: string | number): string => {
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) return "₱0.00";
  const magnitude = `₱${PESOS.format(Math.abs(numeric))}`;
  return numeric < 0 ? `−${magnitude}` : magnitude;
};
