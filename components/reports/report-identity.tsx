export function ReportIdentity({
  name,
  nisn,
  period,
  grade,
  details = [],
}: {
  name: string
  nisn: string | null
  period: string
  grade?: number
  details?: [string, string | null | undefined][]
}) {
  const fields = [
    ["Name", name],
    ["Student ID", nisn],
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
