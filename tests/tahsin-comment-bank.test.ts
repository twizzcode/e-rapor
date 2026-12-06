import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

import {
  applyReportComments,
  commentIds,
  fillScoreComment,
  parseCommentBank,
} from "../lib/tahsin-comment-bank"
import { blankSemesterPayload } from "../lib/tahsin-semester"

const migration = readFileSync(
  new URL("../drizzle/0021_add_tahsin_comment_bank.sql", import.meta.url),
  "utf8"
)
const rows = [...migration.matchAll(/\('([^']+)', '((?:[^']|'')*)'\)/g)].map(
  ([, id, body]) => ({ id, body: body.replaceAll("''", "'") })
)
assert.equal(rows.length, 32)
assert.deepEqual(new Set(rows.map(({ id }) => id)), new Set(commentIds))
assert.deepEqual(parseCommentBank(rows), rows)
assert.deepEqual(parseCommentBank(rows.slice(0, 1)), rows.slice(0, 1))
assert.equal(parseCommentBank([]), null)
const comments = Object.fromEntries(rows.map(({ id, body }) => [id, body]))
assert.equal(
  fillScoreComment(comments, "tahsin.makharijul_huruf", 90, ""),
  comments["tahsin.makharijul_huruf:Mumtaz"]
)
assert.equal(
  fillScoreComment(comments, "tahfidz.daily", 89.5, ""),
  comments["tahfidz.daily:Jayyid Jiddan"]
)
assert.equal(
  fillScoreComment(comments, "tahfidz.exam", 0, ""),
  comments["tahfidz.exam:Maqbul"]
)
assert.equal(fillScoreComment(comments, "tahfidz.exam", null, ""), "")
assert.equal(
  fillScoreComment(comments, "tahfidz.exam", 100, "Manual note"),
  "Manual note"
)
const report = blankSemesterPayload()
report.tahsin.makharijul_huruf.score = 90
report.dailyMemorization = [
  {
    juz: 30,
    surahNumber: 78,
    surahName: "An-Naba'",
    verseRange: "1–40",
    status: "",
    fluency: 90,
    tajwid: 85,
    remarks: "",
  },
]
report.visibleExamJuz = [30, 29, 28]
report.exams = report.exams.map((exam) => ({
  ...exam,
  fluency: 90,
  tajwid: exam.juz === 28 ? null : 85,
  status: exam.juz === 29 ? "Pending" : "",
}))
report.overallPredicate = "Mumtaz"
report.homeSupport = "Manual note"
const filled = applyReportComments(comments, report)
assert.equal(
  filled.tahsin.makharijul_huruf.description,
  comments["tahsin.makharijul_huruf:Mumtaz"]
)
assert.equal(
  filled.dailyMemorization[0].remarks,
  comments["tahfidz.daily:Jayyid Jiddan"]
)
assert.deepEqual(
  filled.exams.slice(0, 4).map((exam) => exam.remarks),
  ["Final score: 87.5 (Jayyid Jiddan).", "", "", ""]
)
assert.equal(filled.mentorNotes, comments["mentor.progress:Mumtaz"])
assert.equal(filled.homeSupport, "Manual note")
const revised = applyReportComments(
  comments,
  {
    ...filled,
    overallPredicate: "Maqbul",
    tahsin: {
      ...filled.tahsin,
      makharijul_huruf: { ...filled.tahsin.makharijul_huruf, score: 75 },
    },
    dailyMemorization: [{ ...filled.dailyMemorization[0], fluency: null }],
  },
  filled
)
assert.equal(
  revised.tahsin.makharijul_huruf.description,
  comments["tahsin.makharijul_huruf:Jayyid"]
)
assert.equal(revised.dailyMemorization[0].remarks, "")
assert.equal(revised.mentorNotes, comments["mentor.progress:Maqbul"])
assert.equal(revised.homeSupport, "Manual note")

assert.equal(parseCommentBank([...rows.slice(1), rows[1]]), null)
assert.equal(
  parseCommentBank([{ ...rows[0], body: " " }, ...rows.slice(1)]),
  null
)
