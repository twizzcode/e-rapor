import assert from "node:assert/strict"

import { reportPageRanges } from "../lib/report-pagination"

const ranges = (
  bottom: number,
  blocks: { top: number; bottom: number }[] = []
) =>
  reportPageRanges(20, bottom, 257, blocks).map((page) => [
    page.top,
    page.bottom,
  ])

const heading = { top: 180, bottom: 220 }
const table = { heading, body: { top: 220, bottom: 440 } }
const rows = [220, 264, 308, 352, 396].map((top) => ({ top, bottom: top + 44 }))
assert.deepEqual(
  reportPageRanges(
    20,
    490,
    257,
    [{ top: heading.top, bottom: rows[0].bottom }, ...rows.slice(1)],
    [table]
  ),
  [
    { top: 20, bottom: 264 }, // First row fits on this sheet.
    { top: 264, bottom: 481, heading }, // Reserve space for the repeated heading.
    { top: 481, bottom: 490 }, // No repeated heading outside the table.
  ]
)
assert.deepEqual(
  reportPageRanges(
    20,
    440,
    230,
    [{ top: heading.top, bottom: rows[0].bottom }, ...rows.slice(1)],
    [table]
  ),
  [
    { top: 20, bottom: 180 },
    { top: 180, bottom: 396 },
    { top: 396, bottom: 440, heading },
  ]
)

assert.deepEqual(ranges(277), [[20, 277]])
assert.deepEqual(ranges(278), [
  [20, 277],
  [277, 278],
])
assert.deepEqual(ranges(410, [{ top: 260, bottom: 340 }]), [
  [20, 260],
  [260, 410],
])
assert.deepEqual(ranges(600, [{ top: 20, bottom: 590 }]), [
  [20, 277],
  [277, 534],
  [534, 600],
])
assert.deepEqual(
  ranges(400, [
    { top: 260, bottom: 300 },
    { top: 245, bottom: 265 },
  ]),
  [
    [20, 245],
    [245, 400],
  ]
)
