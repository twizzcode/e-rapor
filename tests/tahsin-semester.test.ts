import assert from "node:assert/strict"

import {
  blankSemesterPayload,
  validAdab,
  visibleExamJuz,
} from "../lib/tahsin-semester"

const payload = blankSemesterPayload()
assert.equal(payload.exams.length, 30)
assert.deepEqual(visibleExamJuz(payload), [])
payload.exams[0].fluency = 0
assert.deepEqual(visibleExamJuz(payload), [30])
payload.visibleExamJuz = []
assert.deepEqual(visibleExamJuz(payload), [])
assert.equal(payload.exams[0].fluency, 0)
payload.visibleExamJuz = [29]
assert.deepEqual(visibleExamJuz(payload), [29])

assert.equal(Object.keys(payload.adab).length, 4)
assert.equal(validAdab(payload.adab), true)
assert.equal(
  validAdab({ ziyadah_discipline: { grade: "B", remarks: "Consistent" } }),
  true
)
assert.equal(
  validAdab({ ziyadah_discipline: { grade: "C", remarks: "" } }),
  true
)
assert.equal(
  validAdab({ ziyadah_discipline: { grade: "D", remarks: "" } }),
  false
)
assert.equal(
  validAdab({ ziyadah_discipline: { grade: "A", remarks: "x".repeat(3001) } }),
  false
)
assert.equal(validAdab({ unknown: { grade: "A", remarks: "" } }), false)
