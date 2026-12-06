"use server"

import { randomUUID } from "node:crypto"
import { eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"

import { db } from "@/db"
import {
  quranGroup,
  quranGroupMember,
  tahsinSemesterReport,
  type TahsinSemesterPayload,
} from "@/db/schema"
import { getSession } from "@/lib/session"
import { validAdab } from "@/lib/tahsin-semester"
import { parseReportDate } from "@/lib/report-date"

export async function saveTahsinSemesterReports(input: {
  groupId: string
  academicYear: number
  semester: number
  reports: { studentId: string; payload: TahsinSemesterPayload }[]
}) {
  const session = await getSession()
  if (!session || !["teacher", "admin"].includes(session.user.role ?? ""))
    return { error: "Only teachers can update reports." }
  if (
    !clean(input.groupId) ||
    !Array.isArray(input.reports) ||
    input.reports.length < 1 ||
    input.reports.length > 200 ||
    input.reports.some((report) => !clean(report?.studentId)) ||
    new Set(input.reports.map((report) => report.studentId)).size !==
      input.reports.length ||
    !Number.isInteger(input.academicYear) ||
    input.academicYear < 2020 ||
    input.academicYear > 2100 ||
    ![1, 2].includes(input.semester)
  )
    return { error: "Invalid report setup." }
  const [group, members] = await Promise.all([
    db.query.quranGroup.findFirst({ where: eq(quranGroup.id, input.groupId) }),
    db
      .select({ studentId: quranGroupMember.studentId })
      .from(quranGroupMember)
      .where(eq(quranGroupMember.groupId, input.groupId)),
  ])
  const memberIds = new Set(members.map(({ studentId }) => studentId))
  if (
    !group ||
    input.reports.some(({ studentId }) => !memberIds.has(studentId)) ||
    (session.user.role !== "admin" && group.mentorId !== session.user.id)
  )
    return { error: "You cannot update this group." }
  const mentorId = group.mentorId ?? session.user.id
  const queries = []
  for (const report of input.reports) {
    const payload = cleanPayload(report.payload)
    if (!payload) return { error: "One or more values are invalid." }
    queries.push(
      db
        .insert(tahsinSemesterReport)
        .values({
          id: randomUUID(),
          studentId: report.studentId,
          groupId: input.groupId,
          mentorId,
          academicYear: input.academicYear,
          semester: input.semester,
          payload,
        })
        .onConflictDoUpdate({
          target: [
            tahsinSemesterReport.studentId,
            tahsinSemesterReport.academicYear,
            tahsinSemesterReport.semester,
          ],
          set: {
            groupId: input.groupId,
            mentorId,
            payload,
            updatedAt: new Date(),
          },
        })
    )
  }
  const [first, ...rest] = queries
  if (first) await db.batch([first, ...rest])
  revalidatePath("/reports/tahsin-tahfidz-semester")
  return { success: "Semester report saved." }
}

function cleanPayload(value: TahsinSemesterPayload) {
  if (!value || typeof value !== "object" || !validAdab(value.adab ?? {}))
    return null
  if (
    value.issueDate !== undefined &&
    value.issueDate !== "" &&
    !parseReportDate(value.issueDate)
  )
    return null
  const textValues = [
    value.curriculumTarget,
    value.cumulativeMemorization,
    value.currentStage,
    value.mentorNotes,
    value.homeSupport,
    value.issueCity ?? "",
  ]
  if (textValues.some((text) => typeof text !== "string" || text.length > 3000))
    return null
  for (const row of Object.values(value.tahsin ?? {}))
    if (
      row.score !== null &&
      (!Number.isFinite(row.score) || row.score < 0 || row.score > 100)
    )
      return null
  if (
    !Array.isArray(value.dailyMemorization) ||
    value.dailyMemorization.length > 250 ||
    !Array.isArray(value.exams) ||
    value.exams.length > 100
  )
    return null
  for (const row of value.dailyMemorization) {
    if (
      !Number.isInteger(row.juz) ||
      row.juz < 1 ||
      row.juz > 30 ||
      !Number.isInteger(row.surahNumber) ||
      row.surahNumber < 1 ||
      row.surahNumber > 114 ||
      [row.fluency, row.tajwid].some(
        (score) =>
          score !== null &&
          (!Number.isFinite(score) || score < 0 || score > 100)
      ) ||
      [row.surahName, row.verseRange, row.status, row.remarks].some(
        (text) => typeof text !== "string" || text.length > 3000
      )
    )
      return null
  }
  const selection = value.visibleExamJuz
  if (
    selection !== undefined &&
    (!Array.isArray(selection) ||
      selection.length > 30 ||
      Array.from(selection).some(
        (juz) => !Number.isInteger(juz) || juz < 1 || juz > 30
      ) ||
      new Set(selection).size !== selection.length)
  )
    return null
  for (const row of value.exams) {
    if (
      (row.juz !== null &&
        (!Number.isInteger(row.juz) || row.juz < 1 || row.juz > 30)) ||
      [row.fluency, row.tajwid].some(
        (score) =>
          score !== null &&
          (!Number.isFinite(score) || score < 0 || score > 100)
      ) ||
      (row.corrections !== null &&
        (!Number.isInteger(row.corrections) || row.corrections < 0)) ||
      [row.examDate, row.status, row.remarks].some(
        (text) => typeof text !== "string" || text.length > 3000
      )
    )
      return null
  }
  return value
}
function clean(value: unknown) {
  return typeof value === "string" && value.length <= 100 ? value : ""
}
