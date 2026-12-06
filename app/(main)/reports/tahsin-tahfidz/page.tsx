import { and, asc, eq } from "drizzle-orm"
import type { Metadata } from "next"

import { TahsinTahfidzWorkspace } from "@/components/reports/tahsin-tahfidz-workspace"
import { db } from "@/db"
import {
  quranGroup,
  quranGroupMember,
  student,
  tahsinTahfidzReport,
  type TahsinTahfidzWeek,
} from "@/db/schema"
import { getSession } from "@/lib/session"
import { getSemesterInYear } from "@/lib/academic-period"

export const metadata: Metadata = {
  title: "Tahsin Tahfidz Report",
  description: "Input and export Tahsin Tahfidz reports.",
}

export default async function TahsinTahfidzReportPage({
  searchParams,
}: {
  searchParams: Promise<{
    groupId?: string
    month?: string
    year?: string
  }>
}) {
  const [params, session, groups] = await Promise.all([
    searchParams,
    getSession(),
    db
      .select({
        id: quranGroup.id,
        name: quranGroup.name,
        mentorId: quranGroup.mentorId,
      })
      .from(quranGroup)
      .where(eq(quranGroup.active, true))
      .orderBy(asc(quranGroup.name)),
  ])
  const month = validNumber(params.month, 1, 12, new Date().getMonth() + 1)
  const year = validNumber(params.year, 2020, 2100, new Date().getFullYear())
  const semester = getSemesterInYear(month)
  const selectedGroup = groups.find((row) => row.id === params.groupId)
  const selectedTeacher = selectedGroup?.mentorId
    ? { id: selectedGroup.mentorId }
    : null

  const rows = selectedGroup
    ? await db
        .select({
          studentId: student.id,
          name: student.name,
          reportId: tahsinTahfidzReport.id,
          levelCategory: tahsinTahfidzReport.levelCategory,
          weeks: tahsinTahfidzReport.weeks,
          targetAchievement: tahsinTahfidzReport.targetAchievement,
          overallPerformance: tahsinTahfidzReport.overallPerformance,
          teacherNotes: tahsinTahfidzReport.teacherNotes,
          recommendation: tahsinTahfidzReport.recommendation,
        })
        .from(quranGroupMember)
        .innerJoin(student, eq(student.id, quranGroupMember.studentId))
        .leftJoin(
          tahsinTahfidzReport,
          and(
            eq(tahsinTahfidzReport.studentId, student.id),
            eq(tahsinTahfidzReport.groupId, selectedGroup.id),
            selectedTeacher
              ? eq(tahsinTahfidzReport.teacherId, selectedTeacher.id)
              : eq(tahsinTahfidzReport.id, "__no_mentor__"),
            eq(tahsinTahfidzReport.semester, semester),
            eq(tahsinTahfidzReport.month, month),
            eq(tahsinTahfidzReport.year, year)
          )
        )
        .where(eq(quranGroupMember.groupId, selectedGroup.id))
        .orderBy(asc(quranGroupMember.position), asc(student.name))
    : []
  const canManage =
    session?.user.role === "teacher" || session?.user.role === "admin"

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <TahsinTahfidzWorkspace
        key={`${selectedGroup?.id}-${selectedTeacher?.id}-${semester}-${month}-${year}`}
        groups={groups}
        initialGroupId={selectedGroup?.id ?? ""}
        initialTeacherId={selectedTeacher?.id ?? ""}
        initialSemester={String(semester)}
        initialMonth={String(month)}
        initialYear={String(year)}
        initialGroupName={selectedGroup?.name ?? ""}
        initialStudents={rows.map((row) => ({
          studentId: row.studentId,
          name: row.name,
          saved: Boolean(row.reportId),
          levelCategory: row.levelCategory ?? "Intermediate",
          weeks: normalizeWeeks(row.weeks),
          targetAchievement: row.targetAchievement ?? "",
          overallPerformance: row.overallPerformance ?? "",
          teacherNotes: row.teacherNotes ?? "",
          recommendation: row.recommendation ?? "",
        }))}
        canManage={canManage}
      />
    </div>
  )
}

function normalizeWeeks(weeks: TahsinTahfidzWeek[] | null) {
  return Array.from({ length: 4 }, (_, index) =>
    weeks?.[index] ? { ...weeks[index] } : blankWeek()
  )
}

function blankWeek(): TahsinTahfidzWeek {
  return {
    dateRange: "",
    tahfidzLines: null,
    murojaahPages: null,
    tahsinPages: null,
    grade: "",
  }
}

function validNumber(
  value: string | undefined,
  minimum: number,
  maximum: number,
  fallback: number
) {
  const number = Number(value)
  return Number.isInteger(number) && number >= minimum && number <= maximum
    ? number
    : fallback
}
