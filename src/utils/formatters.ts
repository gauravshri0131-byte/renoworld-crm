/**
 * Formats a number to Indian Rupee standard format (en-IN).
 * Shows 2 decimal places when fractional (e.g. ₹76,225.64), integer when exact (e.g. ₹64,598).
 */
export function formatINR(amount: number | undefined | null, forceDecimals = false): string {
  if (amount === undefined || amount === null || isNaN(amount)) {
    return '₹0';
  }
  const hasFraction = Math.abs(amount % 1) > 0.001;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: forceDecimals ? 2 : hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Formats a number in en-IN without currency symbol (for BOQ & spreadsheet alignment).
 */
export function formatNumberIN(value: number | undefined | null): string {
  if (value === undefined || value === null || isNaN(value)) {
    return '0';
  }
  const hasFraction = Math.abs(value % 1) > 0.001;
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(value);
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
