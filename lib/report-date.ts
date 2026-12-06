export function parseReportDate(value: unknown) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value.startsWith("0000")
  )
    return
  const date = new Date(`${value}T00:00:00Z`)
  if (
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  )
    return date
}

export function formatReportIssueDate(value: unknown) {
  const date = parseReportDate(value)
  return date
    ? new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(date)
    : ""
}
