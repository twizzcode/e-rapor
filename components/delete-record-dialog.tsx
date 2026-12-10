"use client"

import type { ReactNode } from "react"

import {
  AlertDialog,
  AlertDialogCancelButton,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"

export function DeleteRecordDialog({
  record,
  kind,
  pending,
  onCancel,
  onConfirm,
  children,
}: {
  record: { id: string; name: string } | null
  kind: "student" | "class"
  pending: boolean
  onCancel: () => void
  onConfirm: (id: string) => void
  children: ReactNode
}) {
  return (
    <AlertDialog
      open={record !== null}
      onOpenChange={(open) => {
        if (!open && !pending) onCancel()
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {kind}?</AlertDialogTitle>
          <AlertDialogDescription>
            <strong>{record?.name}</strong> will be permanently deleted.{" "}
            {children}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancelButton disabled={pending}>
            Cancel
          </AlertDialogCancelButton>
          <Button
            variant="destructive"
            disabled={pending || !record}
            onClick={() => record && onConfirm(record.id)}
          >
            {pending ? "Deleting…" : `Delete ${kind}`}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
