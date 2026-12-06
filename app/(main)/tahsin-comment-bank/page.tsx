import type { Metadata } from "next"

import { db } from "@/db"
import { tahsinCommentTemplate } from "@/db/schema"
import { getSession } from "@/lib/session"

import { CommentBankEditor } from "./comment-bank-editor"

export const metadata: Metadata = { title: "Tahsin/Tahfidz Comment Bank" }

export default async function Page() {
  const [session, rows] = await Promise.all([
    getSession(),
    db.select().from(tahsinCommentTemplate),
  ])

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <CommentBankEditor
        initialComments={Object.fromEntries(
          rows.map(({ id, body }) => [id, body])
        )}
        canManage={session?.user.role === "admin"}
      />
    </div>
  )
}
