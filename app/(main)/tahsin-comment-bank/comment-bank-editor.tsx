"use client"

import * as React from "react"

import {
  ReportAutosaveStatus,
  useReportAutosave,
} from "@/components/reports/report-autosave"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  commentContexts,
  commentGrades,
  commentIds,
} from "@/lib/tahsin-comment-bank"

import { saveTahsinCommentBank } from "./actions"

export function CommentBankEditor({
  initialComments,
  canManage,
}: {
  initialComments: Record<string, string>
  canManage: boolean
}) {
  const [comments, setComments] = React.useState(initialComments)
  const autosave = useReportAutosave(comments, canManage, (draft, saved) =>
    saveTahsinCommentBank(
      commentIds
        .filter((id) => draft[id] !== saved[id])
        .map((id) => ({ id, body: draft[id] ?? "" }))
    )
  )

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Tahsin/Tahfidz Comment Bank</CardTitle>
          <CardDescription>
            English report templates by assessment and predicate.
          </CardDescription>
          {canManage && (
            <CardAction>
              <ReportAutosaveStatus {...autosave} />
            </CardAction>
          )}
        </CardHeader>
      </Card>
      {commentContexts.map(([context, label]) => (
        <Card key={context}>
          <CardHeader className="border-b">
            <CardTitle>{label}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {commentGrades.map(([grade, range]) => {
              const id = `${context}:${grade}`
              return (
                <Field key={id}>
                  <FieldLabel htmlFor={id}>
                    {grade} ({range})
                  </FieldLabel>
                  <textarea
                    id={id}
                    className="border border-input bg-background p-2 text-sm"
                    rows={4}
                    maxLength={3000}
                    readOnly={!canManage}
                    value={comments[id] ?? ""}
                    onChange={(event) => {
                      const body = event.target.value
                      setComments((current) => ({ ...current, [id]: body }))
                    }}
                  />
                </Field>
              )
            })}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
