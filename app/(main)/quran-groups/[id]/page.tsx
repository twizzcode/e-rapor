import Link from "next/link"
import { asc, eq, isNull } from "drizzle-orm"
import { notFound } from "next/navigation"
import { PencilIcon } from "lucide-react"

import { QuranGroupMembers } from "@/components/quran-groups/quran-group-members"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { db } from "@/db"
import {
  classGroup,
  classMember,
  quranGroup,
  quranGroupMember,
  student,
  user,
} from "@/db/schema"
import { getSession } from "@/lib/session"

export default async function QuranGroupPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const [{ id }, session] = await Promise.all([params, getSession()])
  const [group] = await db
    .select({
      id: quranGroup.id,
      name: quranGroup.name,
      mentorId: quranGroup.mentorId,
      mentorName: user.name,
    })
    .from(quranGroup)
    .leftJoin(user, eq(user.id, quranGroup.mentorId))
    .where(eq(quranGroup.id, id))
    .limit(1)
  if (!group) notFound()
  const base = {
    id: student.id,
    name: student.name,
    nis: student.nis,
    className: classGroup.name,
  }
  const [members, availableStudents] = await Promise.all([
    db
      .select(base)
      .from(quranGroupMember)
      .innerJoin(student, eq(student.id, quranGroupMember.studentId))
      .leftJoin(classMember, eq(classMember.studentId, student.id))
      .leftJoin(classGroup, eq(classGroup.id, classMember.classId))
      .where(eq(quranGroupMember.groupId, id))
      .orderBy(asc(quranGroupMember.position)),
    db
      .select({ ...base, nisn: student.nisn })
      .from(student)
      .leftJoin(quranGroupMember, eq(quranGroupMember.studentId, student.id))
      .leftJoin(classMember, eq(classMember.studentId, student.id))
      .leftJoin(classGroup, eq(classGroup.id, classMember.classId))
      .where(isNull(quranGroupMember.studentId))
      .orderBy(asc(student.name)),
  ])
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          {group.name}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Tahsin/Tahfidz group details and student membership.
        </p>
      </div>
      <Card>
        <CardHeader className="border-b">
          <CardTitle>{group.name}</CardTitle>
          {session?.user.role === "admin" && (
            <CardAction>
              <Link
                href={`/quran-groups/${id}/edit`}
                className={buttonVariants({ variant: "outline" })}
              >
                <PencilIcon />
                Edit group
              </Link>
            </CardAction>
          )}
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <Detail label="Group name" value={group.name} />
          <Detail label="Mentor" value={group.mentorName} />
        </CardContent>
      </Card>
      <QuranGroupMembers
        groupId={id}
        groupName={group.name}
        initialMembers={members}
        initialAvailableStudents={availableStudents}
        canManage={session?.user.role === "admin"}
      />
    </div>
  )
}

function Detail({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm">{value || "—"}</dd>
    </div>
  )
}
