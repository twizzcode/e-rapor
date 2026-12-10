import { and, asc, eq } from "drizzle-orm"
import { notFound } from "next/navigation"
import type { Metadata } from "next"

import { ReportExportMenu } from "@/components/reports/report-export-menu"
import { ReportLayoutEditor } from "@/components/reports/report-layout-editor"
import { TahsinSemesterDocument } from "@/components/reports/tahsin-semester-document"
import { db } from "@/db"
import {
  quranGroup,
  quranGroupMember,
  schoolProfile,
  student,
  tahsinSemesterReport,
  teacher,
  user,
} from "@/db/schema"
import { createR2DataUrl } from "@/lib/r2"

export const metadata: Metadata = {
  title: "Semester Tahsin/Tahfidz Report Export",
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    groupId?: string
    academicYear?: string
    semester?: string
  }>
}) {
  const query = await searchParams
  const groupId = query.groupId
  const academicYear = Number(query.academicYear)
  const semester = Number(query.semester)
  if (
    typeof groupId !== "string" ||
    !groupId ||
    groupId.length > 100 ||
    !Number.isInteger(academicYear) ||
    academicYear < 2020 ||
    academicYear > 2100 ||
    typeof query.academicYear !== "string" ||
    typeof query.semester !== "string" ||
    ![1, 2].includes(semester)
  )
    notFound()

  const [[group], school, students] = await Promise.all([
    db
      .select({
        name: quranGroup.name,
        mentor: user.name,
        signatureKey: teacher.signatureKey,
      })
      .from(quranGroup)
      .leftJoin(user, eq(user.id, quranGroup.mentorId))
      .leftJoin(teacher, eq(teacher.userId, user.id))
      .where(and(eq(quranGroup.id, groupId), eq(quranGroup.active, true))),
    db.query.schoolProfile.findFirst({ where: eq(schoolProfile.id, "main") }),
    db
      .select({
        id: student.id,
        name: student.name,
        nisn: student.nisn,
        payload: tahsinSemesterReport.payload,
      })
      .from(quranGroupMember)
      .innerJoin(student, eq(student.id, quranGroupMember.studentId))
      .leftJoin(
        tahsinSemesterReport,
        and(
          eq(tahsinSemesterReport.studentId, student.id),
          eq(tahsinSemesterReport.academicYear, academicYear),
          eq(tahsinSemesterReport.semester, semester)
        )
      )
      .where(eq(quranGroupMember.groupId, groupId))
      .orderBy(asc(quranGroupMember.position), asc(student.name)),
  ])
  if (!group) notFound()

  const [mentorSignature, logoUrl, foundationLogoUrl, stamp] =
    await Promise.all(
      [
        group.signatureKey,
        school?.logoKey,
        school?.foundationLogoKey,
        school?.stampKey,
      ].map(async (key) => {
        if (!key) return null
        try {
          return await createR2DataUrl(key)
        } catch (error) {
          console.error("Failed to load semester report image", error)
          return null
        }
      })
    )
  const yearLabel = `${academicYear}/${academicYear + 1}`
  const period = `${semester === 1 ? "First" : "Second"} Semester ${yearLabel}`
  const address = [
    school?.street,
    school?.village,
    school?.district,
    school?.regency,
    school?.province,
    school?.postalCode,
  ]
    .filter(Boolean)
    .join(", ")

  return (
    <div className="monthly-report-export">
      <div className="monthly-report-toolbar">
        <div>
          <h1 className="font-heading text-lg font-medium">
            Semester Tahsin/Tahfidz Report Export
          </h1>
          <p className="text-xs text-muted-foreground">
            {group.name} · {period} · {students.length} students
          </p>
          <p className="text-xs text-muted-foreground">
            Preview uses saved assessments. Unfilled fields stay blank.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ReportLayoutEditor mode="tahsin-semester" />
          <ReportExportMenu
            pageSelector=".tahsin-semester-print-page"
            showStampOption={Boolean(stamp)}
            periodLabel={`Tahsin Tahfidz - ${group.name} - ${academicYear}-${academicYear + 1} - Semester ${semester}`}
          />
        </div>
      </div>
      <TahsinSemesterDocument
        students={students}
        period={period}
        academicYear={yearLabel}
        school={{
          name: school?.name ?? "School",
          address,
          logoUrl,
          foundationLogoUrl,
        }}
        mentor={{ name: group.mentor, signature: mentorSignature }}
        stamp={stamp}
      />
    </div>
  )
}
