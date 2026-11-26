/**
 * Formats a number to Indian Rupee standard format (en-IN).
 * e.g., 450000 -> "₹4,50,000"
 */
export function formatINR(amount: number | undefined | null): string {
  if (amount === undefined || amount === null || isNaN(amount)) {
    return '₹0';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Formats a large number into Indian Lakhs (L) or Crores (Cr) for KPI cards.
 * e.g., 4850000 -> "₹48.5L", 12500000 -> "₹1.25Cr"
 */
export function formatCompactINR(amount: number): string {
  if (amount >= 10000000) {
    const cr = amount / 10000000;
    return `₹${cr.toFixed(cr % 1 === 0 ? 0 : 2)}Cr`;
  }
  if (amount >= 100000) {
    const lakhs = amount / 100000;
    return `₹${lakhs.toFixed(lakhs % 1 === 0 ? 0 : 1)}L`;
  }
  return formatINR(amount);
}
