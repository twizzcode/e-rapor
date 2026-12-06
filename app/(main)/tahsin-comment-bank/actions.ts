"use server"

import type { BatchItem } from "drizzle-orm/batch"
import { revalidatePath } from "next/cache"

import { db } from "@/db"
import { tahsinCommentTemplate } from "@/db/schema"
import { getSession } from "@/lib/session"
import { parseCommentBank } from "@/lib/tahsin-comment-bank"

export async function saveTahsinCommentBank(input: unknown) {
  const session = await getSession()
  if (session?.user.role !== "admin") {
    return { error: "Only an Admin Teacher can manage this comment bank." }
  }

  const rows = parseCommentBank(input)
  if (!rows) return { error: "All comments must contain 1–3000 characters." }

  try {
    const [first, ...rest] = rows.map((row): BatchItem<"pg"> =>
      db
        .insert(tahsinCommentTemplate)
        .values(row)
        .onConflictDoUpdate({
          target: tahsinCommentTemplate.id,
          set: { body: row.body },
        })
    )
    if (first) await db.batch([first, ...rest])
  } catch (error) {
    console.error("Failed to save Tahsin/Tahfidz comment bank", error)
    return { error: "Could not save comment bank. Try again." }
  }

  revalidatePath("/tahsin-comment-bank")
  revalidatePath("/reports/tahsin-tahfidz-semester")
  return { success: "Comment bank saved." }
}
