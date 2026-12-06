import { eq } from "drizzle-orm"
import { notFound, redirect } from "next/navigation"
import type { Metadata } from "next"

import { QuranGroupForm } from "@/components/quran-groups/quran-group-form"
import { db } from "@/db"
import { quranGroup } from "@/db/schema"
import { getActiveTeacherOptions } from "@/lib/class-options"
import { getSession } from "@/lib/session"

export const metadata: Metadata = { title: "Edit Tahsin/Tahfidz Group" }

export default async function EditQuranGroupPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const [{ id }, session, mentors] = await Promise.all([
    params,
    getSession(),
    getActiveTeacherOptions(),
  ])
  if (session?.user.role !== "admin") redirect(`/quran-groups/${id}`)
  const group = await db.query.quranGroup.findFirst({
    where: eq(quranGroup.id, id),
  })
  if (!group) notFound()
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Edit Tahsin/Tahfidz Group
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Update {group.name} information.
        </p>
      </div>
      <QuranGroupForm
        group={{
          id: group.id,
          name: group.name,
          mentorId: group.mentorId ?? "",
        }}
        mentors={mentors}
      />
    </div>
  )
}
