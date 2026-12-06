import { and, asc, eq } from "drizzle-orm"
import type { Metadata } from "next"

import { TahsinSemesterWorkspace } from "@/components/reports/tahsin-semester-workspace"
import { db } from "@/db"
import {
  classGroup,
  classMember,
  quranGroup,
  quranGroupMember,
  student,
  tahsinCommentTemplate,
  tahsinSemesterReport,
} from "@/db/schema"
import { getSemesterInYear } from "@/lib/academic-period"
import { getSession } from "@/lib/session"
import { blankSemesterPayload } from "@/lib/tahsin-semester"
import type { QuranSurah } from "@/lib/quran-juz"

export const metadata: Metadata = { title: "Semester Tahsin/Tahfidz Report" }

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    groupId?: string
    academicYear?: string
    semester?: string
  }>
}) {
  const [params, session, groups, surahs, comments] = await Promise.all([
    searchParams,
    getSession(),
    db
      .select({ id: quranGroup.id, name: quranGroup.name })
      .from(quranGroup)
      .where(eq(quranGroup.active, true))
      .orderBy(asc(quranGroup.name)),
    fetch("https://equran.id/api/v2/surat", { next: { revalidate: 86400 } })
      .then(async (response) => {
        if (!response.ok) throw new Error(`eQuran returned ${response.status}`)
        const body = (await response.json()) as { data?: QuranSurah[] }
        return body.data ?? []
      })
      .catch((error) => {
        console.error("Failed to load eQuran surahs", error)
        return [] as QuranSurah[]
      }),
    db.select().from(tahsinCommentTemplate),
  ])
  const groupId = groups.some((group) => group.id === params.groupId)
    ? params.groupId!
    : ""
  const now = new Date()
  const academicYear = valid(
    params.academicYear,
    2020,
    2100,
    now.getMonth() + 1 >= 7 ? now.getFullYear() : now.getFullYear() - 1
  )
  const semester = valid(
    params.semester,
    1,
    2,
    getSemesterInYear(now.getMonth() + 1)
  )
  const rows = groupId
    ? await db
        .select({
          id: student.id,
          name: student.name,
          nis: student.nis,
          className: classGroup.name,
          reportId: tahsinSemesterReport.id,
          payload: tahsinSemesterReport.payload,
        })
        .from(quranGroupMember)
        .innerJoin(student, eq(student.id, quranGroupMember.studentId))
        .leftJoin(classMember, eq(classMember.studentId, student.id))
        .leftJoin(classGroup, eq(classGroup.id, classMember.classId))
        .leftJoin(
          tahsinSemesterReport,
          and(
            eq(tahsinSemesterReport.studentId, student.id),
            eq(tahsinSemesterReport.academicYear, academicYear),
            eq(tahsinSemesterReport.semester, semester)
          )
        )
        .where(eq(quranGroupMember.groupId, groupId))
        .orderBy(asc(quranGroupMember.position))
    : []
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <TahsinSemesterWorkspace
        key={`${groupId}-${academicYear}-${semester}`}
        groups={groups}
        groupId={groupId}
        academicYear={academicYear}
        semester={semester}
        surahs={surahs}
        comments={Object.fromEntries(
          comments.map(({ id, body }) => [id, body])
        )}
        students={rows.map((row) => ({
          id: row.id,
          name: row.name,
          nis: row.nis,
          className: row.className ?? "",
          payload: row.payload ?? blankSemesterPayload(),
          saved: Boolean(row.reportId),
        }))}
        canManage={
          session?.user.role === "teacher" || session?.user.role === "admin"
        }
      />
    </div>
  )
}
function valid(
  value: string | undefined,
  min: number,
  max: number,
  fallback: number
) {
  const n = Number(value)
  return Number.isInteger(n) && n >= min && n <= max ? n : fallback
}
