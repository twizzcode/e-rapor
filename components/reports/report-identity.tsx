export function ReportIdentity({
  name,
  nis,
  period,
  grade,
  details = [],
}: {
  name: string
  nis: string | null
  period: string
  grade?: number
  details?: [string, string | null | undefined][]
}) {
  const fields = [
    ["Name", name],
    ["Student ID", nis],
    ...(grade === undefined ? [] : [["Grade", grade]]),
    ["Period", period],
    ...details,
  ]

  return (
    <dl className="report-identity">
      {fields.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>: {value}</dd>
        </div>
      ))}
    </dl>
  )
}
