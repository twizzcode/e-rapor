import assert from "node:assert/strict"
import { renderToStaticMarkup } from "react-dom/server"

import {
  changedReportRows,
  ReportAutosaveStatus,
} from "../components/reports/report-autosave"

type Row = { id: string; score: number | null }
const initial: Row[] = [
  { id: "student-1", score: null },
  { id: "student-2", score: null },
]
const submitted: Row[] = [
  { ...initial[0], score: 90 },
  { ...initial[1], score: 75 },
]
const editedWhileSaving = [{ ...submitted[0], score: 92 }, submitted[1]]

assert.deepEqual(
  changedReportRows(
    initial,
    initial.map((row) => ({ ...row }))
  ),
  []
)
assert.deepEqual(changedReportRows(submitted, initial), submitted)
assert.deepEqual(changedReportRows(editedWhileSaving, submitted), [
  editedWhileSaving[0],
])
assert.deepEqual(changedReportRows(initial, submitted), initial)

for (const [status, label] of [
  [{ dirty: false, saving: false }, "Up to date"],
  [{ dirty: true, saving: false }, "Unsaved changes"],
  [{ dirty: true, saving: true }, "Saving"],
  [
    { dirty: true, saving: false, error: "Database unavailable." },
    "Not saved: Database unavailable.",
  ],
] as const) {
  const html = renderToStaticMarkup(
    <ReportAutosaveStatus error={undefined} {...status} />
  )
  assert.ok(html.includes('role="status"'))
  assert.ok(html.includes(label))
}
