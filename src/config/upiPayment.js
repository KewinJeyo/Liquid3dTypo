/**
 * Central UPI payment configuration.
 * Replace `upiId` and `payeeName` below with your verified UPI details.
 * These values are locked in source code and never read from user input, URLs, or localStorage.
 */
export const UPI_CONFIG = Object.freeze({
  upiId: 'kevinjeyo010@okicici',
  payeeName: 'Kevin K Jeyo',
  currency: 'INR',
  transactionNote: 'Buy me a Pazhampori',
  presetAmounts: Object.freeze([15, 30, 100]),
  minAmount: 1,
  maxAmount: 10000,
})

export function parseValidUpiAmount(rawAmount) {
  const num = typeof rawAmount === 'number' ? rawAmount : Number(String(rawAmount).trim())
  if (!Number.isFinite(num)) return null
  if (num < UPI_CONFIG.minAmount || num > UPI_CONFIG.maxAmount) return null

  const rounded = Math.round(num * 100) / 100
  if (rounded < UPI_CONFIG.minAmount) return null
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2)
}

export function buildUpiPaymentUrl(rawAmount) {
  const formattedAmount = parseValidUpiAmount(rawAmount)
  if (!formattedAmount) {
    throw new Error(
      `Enter a valid amount between ₹${UPI_CONFIG.minAmount} and ₹${UPI_CONFIG.maxAmount}.`
    )
  }

  const params = new URLSearchParams({
    pa: UPI_CONFIG.upiId,
    pn: UPI_CONFIG.payeeName,
    am: formattedAmount,
    cu: UPI_CONFIG.currency,
    tn: UPI_CONFIG.transactionNote,
  })

  return `upi://pay?${params.toString().replace(/\+/g, '%20')}`
}
