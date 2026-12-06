import type { TahsinSemesterPayload } from "@/db/schema"

import { predicate, tahsinDomains, visibleExamJuz } from "./tahsin-semester"

export const commentContexts = [
  ...tahsinDomains.map(
    ([key, label]) => [`tahsin.${key}`, `A. ${label}`] as const
  ),
  ["tahfidz.daily", "B.1. Daily Memorization & Revision"],
  ["tahfidz.exam", "B.2. Single-Sitting 1-Juz Examination"],
  ["mentor.progress", "D. Mentor's Progress Notes & Commendation"],
  ["mentor.home_support", "D. Recommended Home Support"],
] as const

export const commentGrades = [
  ["Mumtaz", "90–100"],
  ["Jayyid Jiddan", "80–89"],
  ["Jayyid", "75–79"],
  ["Maqbul", "< 75"],
] as const

export const commentIds = commentContexts.flatMap(([context]) =>
  commentGrades.map(([grade]) => `${context}:${grade}`)
)

export function fillScoreComment(
  comments: Record<string, string>,
  context: string,
  score: number | null,
  existing: string
) {
  if (
    existing.trim() ||
    score === null ||
    !Number.isFinite(score) ||
    score < 0 ||
    score > 100
  )
    return existing
  return comments[`${context}:${predicate(score)}`] ?? existing
}

export function assessmentAverage({
  fluency,
  tajwid,
}: {
  fluency: number | null
  tajwid: number | null
}) {
  return fluency === null ||
    tajwid === null ||
    !Number.isFinite(fluency) ||
    fluency < 0 ||
    fluency > 100 ||
    !Number.isFinite(tajwid) ||
    tajwid < 0 ||
    tajwid > 100
    ? null
    : (fluency + tajwid) / 2
}

export function applyReportComments(
  comments: Record<string, string>,
  payload: TahsinSemesterPayload,
  previous?: TahsinSemesterPayload
): TahsinSemesterPayload {
  function refresh(value: string, suggestion: string, oldSuggestion: string) {
    if (previous && suggestion === oldSuggestion) return value
    return !value.trim() || value === oldSuggestion ? suggestion : value
  }
  const scoreComment = (context: string, score: number | null) =>
    fillScoreComment(comments, context, score, "")
  const examJuz = visibleExamJuz(payload)
  const oldExamJuz = previous ? visibleExamJuz(previous) : []
  function examComment(exam: TahsinSemesterPayload["exams"][number]) {
    const score = assessmentAverage(exam)
    // ponytail: score-only until exam results and single-sitting claims can be verified.
    return score === null || exam.status.trim().toLowerCase() === "pending"
      ? ""
      : `Final score: ${score} (${predicate(score)}).`
  }
  return {
    ...payload,
    tahsin: Object.fromEntries(
      Object.entries(payload.tahsin).map(([key, row]) => [
        key,
        {
          ...row,
          description: refresh(
            row.description,
            scoreComment(`tahsin.${key}`, row.score),
            scoreComment(`tahsin.${key}`, previous?.tahsin[key]?.score ?? null)
          ),
        },
      ])
    ),
    dailyMemorization: payload.dailyMemorization.map((row) => {
      const old = previous?.dailyMemorization.find(
        (entry) =>
          entry.juz === row.juz && entry.surahNumber === row.surahNumber
      )
      return {
        ...row,
        remarks: refresh(
          row.remarks,
          scoreComment("tahfidz.daily", assessmentAverage(row)),
          old ? scoreComment("tahfidz.daily", assessmentAverage(old)) : ""
        ),
      }
    }),
    exams: payload.exams.map((row) => {
      if (row.juz === null || !examJuz.includes(row.juz)) return row
      const old = previous?.exams.find((entry) => entry.juz === row.juz)
      return {
        ...row,
        remarks: refresh(
          row.remarks,
          examComment(row),
          old && oldExamJuz.includes(row.juz) ? examComment(old) : ""
        ),
      }
    }),
    mentorNotes: refresh(
      payload.mentorNotes,
      comments[`mentor.progress:${payload.overallPredicate}`] ?? "",
      comments[`mentor.progress:${previous?.overallPredicate}`] ?? ""
    ),
    homeSupport: refresh(
      payload.homeSupport,
      comments[`mentor.home_support:${payload.overallPredicate}`] ?? "",
      comments[`mentor.home_support:${previous?.overallPredicate}`] ?? ""
    ),
  }
}

export function parseCommentBank(input: unknown) {
  if (
    !Array.isArray(input) ||
    !input.length ||
    input.length > commentIds.length
  )
    return null
  const seen = new Set(commentIds)
  const rows: { id: string; body: string }[] = []
  for (const entry of input) {
    if (
      !entry ||
      typeof entry.id !== "string" ||
      !seen.delete(entry.id) ||
      typeof entry.body !== "string" ||
      !entry.body.trim() ||
      entry.body.length > 3000
    )
      return null
    rows.push({ id: entry.id, body: entry.body })
  }
  return rows
}
