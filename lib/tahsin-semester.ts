import type { TahsinSemesterPayload } from "@/db/schema"

export const tahsinDomains = [
  ["makharijul_huruf", "Makharijul Huruf"],
  ["shifatul_huruf", "Shifatul Huruf"],
  ["ahkamul_huruf_mad", "Ahkamul Huruf & Mad"],
  ["fluency_fashahah", "Fluency & Fashahah"],
] as const

export const adabAspects = [
  ["ziyadah_discipline", "Ziyadah Discipline (New memorization targets)"],
  [
    "murajaah_consistency",
    "Muraja'ah Consistency (Reviewing prior memorization)",
  ],
  ["halaqah_etiquette", "Halaqah Etiquette & Respect for the Mushaf"],
  ["learning_enthusiasm", "Enthusiasm & Independent Qur'anic Learning"],
] as const

// ponytail: default scale only; load approved school policy when available.
export const adabGrades = ["A", "B", "C"]
export const adabRemarksMaxLength = 3000

export function validAdab(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false
  return Object.entries(value).every(
    ([key, row]) =>
      adabAspects.some(([aspect]) => aspect === key) &&
      row &&
      typeof row === "object" &&
      (row.grade === "" || adabGrades.includes(row.grade)) &&
      typeof row.remarks === "string" &&
      row.remarks.length <= adabRemarksMaxLength
  )
}

export function predicate(score: number | null) {
  if (score === null) return "—"
  if (score >= 90) return "Mumtaz"
  if (score >= 80) return "Jayyid Jiddan"
  if (score >= 75) return "Jayyid"
  return "Maqbul"
}

export function visibleExamJuz(payload: TahsinSemesterPayload) {
  return (
    payload.visibleExamJuz ??
    payload.exams.flatMap((exam) =>
      exam.juz !== null &&
      (exam.examDate ||
        exam.fluency !== null ||
        exam.tajwid !== null ||
        exam.corrections !== null ||
        exam.status ||
        exam.remarks)
        ? [exam.juz]
        : []
    )
  )
}

export function blankSemesterPayload(): TahsinSemesterPayload {
  return {
    curriculumTarget: "",
    cumulativeMemorization: "",
    currentStage: "",
    tahsin: Object.fromEntries(
      tahsinDomains.map(([key]) => [key, { score: null, description: "" }])
    ),
    dailyMemorization: [],
    exams: Array.from({ length: 30 }, (_, index) => ({
      juz: 30 - index,
      examDate: "",
      fluency: null,
      tajwid: null,
      corrections: null,
      status: "",
      remarks: "",
    })),
    adab: Object.fromEntries(
      adabAspects.map(([key]) => [key, { grade: "", remarks: "" }])
    ),
    overallPredicate: "",
    mentorNotes: "",
    homeSupport: "",
  }
}
