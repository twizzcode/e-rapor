"use server"

import { and, desc, eq, inArray, isNull, or } from "drizzle-orm"
import type { BatchItem } from "drizzle-orm/batch"
import { revalidatePath } from "next/cache"

import { db } from "@/db"
import {
  quranGroup,
  quranGroupMember,
  student,
  teacher,
  user,
} from "@/db/schema"
import { getSession } from "@/lib/session"

export type QuranGroupRow = {
  id: string
  name: string
  mentorId: string
  mentorName: string
  studentCount: number
}

async function isAdmin() {
  return (await getSession())?.user.role === "admin"
}

export async function saveQuranGroups(
  rows: QuranGroupRow[],
  deletedIds: string[]
) {
  if (!(await isAdmin())) return { error: "Only admin can manage groups." }
  if (rows.length > 100 || deletedIds.length > 100)
    return { error: "Too many groups." }

  const cleanRows = rows.map((row) => ({
    id: clean(row.id),
    name: clean(row.name),
    mentorId: clean(row.mentorId) || null,
  }))
  if (
    cleanRows.some((row) => !row.id || !row.name) ||
    new Set(cleanRows.map((row) => row.name.toLocaleLowerCase("id"))).size !==
      cleanRows.length
  )
    return { error: "Group names must be valid and unique." }

  const mentorIds = [
    ...new Set(
      cleanRows.flatMap((row) => (row.mentorId ? [row.mentorId] : []))
    ),
  ]
  if (mentorIds.length) {
    const valid = await db
      .select({ id: user.id })
      .from(user)
      .leftJoin(teacher, eq(teacher.userId, user.id))
      .where(
        and(
          inArray(user.id, mentorIds),
          or(eq(user.role, "teacher"), eq(user.role, "admin")),
          or(eq(teacher.active, true), isNull(teacher.active))
        )
      )
    if (valid.length !== mentorIds.length)
      return { error: "Select valid active mentors." }
  }

  try {
    const queries: BatchItem<"pg">[] = deletedIds.map((id) =>
      db.delete(quranGroup).where(eq(quranGroup.id, clean(id)))
    )
    for (const row of cleanRows)
      queries.push(
        db
          .insert(quranGroup)
          .values(row)
          .onConflictDoUpdate({
            target: quranGroup.id,
            set: {
              name: row.name,
              mentorId: row.mentorId,
              updatedAt: new Date(),
            },
          })
      )
    if (queries.length)
      await db.batch(queries as [BatchItem<"pg">, ...BatchItem<"pg">[]])
  } catch (error) {
    console.error("Failed to save Quran groups", error)
    return { error: "Could not save groups. Names must be unique." }
  }
  revalidatePath("/quran-groups")
  return { success: "Tahsin/Tahfidz groups saved." }
}

export type QuranGroupFormState = {
  error?: string
  success?: string
  groupId?: string
}

export async function updateQuranGroup(
  _state: QuranGroupFormState,
  formData: FormData
): Promise<QuranGroupFormState> {
  if (!(await isAdmin())) return { error: "Only admin can manage groups." }
  const id = clean(formData.get("id"))
  const name = clean(formData.get("name"))
  const mentorId = clean(formData.get("mentorId"))
  if (!id || !name || !mentorId) {
    return { error: "Group name and mentor are required." }
  }

  const [group, mentor] = await Promise.all([
    db.query.quranGroup.findFirst({ where: eq(quranGroup.id, id) }),
    db
      .select({ id: user.id })
      .from(user)
      .leftJoin(teacher, eq(teacher.userId, user.id))
      .where(
        and(
          eq(user.id, mentorId),
          or(eq(user.role, "teacher"), eq(user.role, "admin")),
          or(eq(teacher.active, true), isNull(teacher.active))
        )
      )
      .limit(1),
  ])
  if (!group) return { error: "Group not found." }
  if (!mentor.length) return { error: "Select a valid active mentor." }

  try {
    await db
      .update(quranGroup)
      .set({ name, mentorId, updatedAt: new Date() })
      .where(eq(quranGroup.id, id))
  } catch (error) {
    console.error("Failed to update Quran group", error)
    return { error: "Could not update group. Name must be unique." }
  }

  revalidatePath("/quran-groups")
  revalidatePath(`/quran-groups/${id}`)
  return { success: "Group details updated.", groupId: id }
}

export async function addQuranGroupMembers(
  groupId: string,
  studentIds: string[]
) {
  if (!(await isAdmin())) return { error: "Only admin can manage members." }
  const ids = [...new Set(studentIds.map(clean))]
  if (
    !clean(groupId) ||
    !ids.length ||
    ids.length > 500 ||
    ids.some((id) => !id)
  )
    return { error: "Select valid students." }
  const [group, available, last] = await Promise.all([
    db.query.quranGroup.findFirst({ where: eq(quranGroup.id, groupId) }),
    db
      .select({ id: student.id })
      .from(student)
      .leftJoin(quranGroupMember, eq(quranGroupMember.studentId, student.id))
      .where(and(inArray(student.id, ids), isNull(quranGroupMember.studentId))),
    db
      .select({ position: quranGroupMember.position })
      .from(quranGroupMember)
      .where(eq(quranGroupMember.groupId, groupId))
      .orderBy(desc(quranGroupMember.position))
      .limit(1),
  ])
  if (!group || available.length !== ids.length)
    return { error: "Student already belongs to another Tahsin/Tahfidz group." }
  await db.insert(quranGroupMember).values(
    ids.map((studentId, index) => ({
      groupId,
      studentId,
      position: (last[0]?.position ?? 0) + index + 1,
    }))
  )
  revalidatePath(`/quran-groups/${groupId}`)
  return { success: `${ids.length} students added.` }
}

export async function removeQuranGroupMember(
  groupId: string,
  studentId: string
) {
  if (!(await isAdmin())) return { error: "Only admin can manage members." }
  await db
    .delete(quranGroupMember)
    .where(
      and(
        eq(quranGroupMember.groupId, clean(groupId)),
        eq(quranGroupMember.studentId, clean(studentId))
      )
    )
  revalidatePath(`/quran-groups/${groupId}`)
  return { success: "Student removed from group." }
}

function clean(value: unknown) {
  return typeof value === "string" && value.trim().length <= 100
    ? value.trim()
    : ""
}
