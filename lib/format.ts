const INR_INT_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
})

const INR_DEC_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
})

const DATE_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
})

/** Formats a numeric amount in INR (0 decimals by default, or up to 2 decimals). */
export function formatInr(amount: number, showDecimals = false): string {
  return showDecimals
    ? INR_DEC_FORMATTER.format(amount)
    : INR_INT_FORMATTER.format(amount)
}

/** Formats a decimal figure (such as NAV or units) with bounded precision. */
export function formatDecimal(value: number, maxDigits = 4): string {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: maxDigits,
  }).format(value)
}

/** Formats an ISO `YYYY-MM-DD` date string into `DD MMM YYYY`. */
export function formatIsoDate(isoDate: string): string {
  return DATE_FORMATTER.format(new Date(`${isoDate}T00:00:00`))
}

/** Formats a day-of-month number with its English ordinal suffix (e.g. `5th`). */
export function formatOrdinalDay(day: number): string {
  const mod100 = day % 100
  if (mod100 >= 11 && mod100 <= 13) return `${day}th`
  const mod10 = day % 10
  if (mod10 === 1) return `${day}st`
  if (mod10 === 2) return `${day}nd`
  if (mod10 === 3) return `${day}rd`
  return `${day}th`
}
