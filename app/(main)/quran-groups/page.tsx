import { and, asc, count, eq, isNull, or } from "drizzle-orm"
import type { Metadata } from "next"

import { QuranGroupGrid } from "@/components/quran-groups/quran-group-grid"
import { db } from "@/db"
import { quranGroup, quranGroupMember, teacher, user } from "@/db/schema"
import { getSession } from "@/lib/session"

export const metadata: Metadata = { title: "Tahsin/Tahfidz Groups" }

export default async function QuranGroupsPage() {
  const [session, groups, mentors] = await Promise.all([
    getSession(),
    db
      .select({
        id: quranGroup.id,
        name: quranGroup.name,
        mentorId: quranGroup.mentorId,
        mentorName: user.name,
        studentCount: count(quranGroupMember.studentId),
      })
      .from(quranGroup)
      .leftJoin(user, eq(user.id, quranGroup.mentorId))
      .leftJoin(quranGroupMember, eq(quranGroupMember.groupId, quranGroup.id))
      .groupBy(quranGroup.id, user.name)
      .orderBy(asc(quranGroup.name)),
    db
      .select({ id: user.id, name: user.name })
      .from(user)
      .leftJoin(teacher, eq(teacher.userId, user.id))
      .where(
        and(
          or(eq(user.role, "teacher"), eq(user.role, "admin")),
          or(eq(teacher.active, true), isNull(teacher.active))
        )
      )
      .orderBy(asc(user.name)),
  ])
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Tahsin/Tahfidz Groups
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage Qur&apos;an learning groups independently from school classes.
        </p>
      </div>
      <QuranGroupGrid
        initialRows={groups.map((row) => ({
          ...row,
          mentorId: row.mentorId ?? "",
          mentorName: row.mentorName ?? "",
        }))}
        mentors={mentors}
        canManage={session?.user.role === "admin"}
      />
    </div>
  )
}
