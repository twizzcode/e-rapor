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
