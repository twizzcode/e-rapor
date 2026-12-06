"use client"

import * as React from "react"
import Link from "next/link"
import {
  DataSheetGrid,
  createTextColumn,
  keyColumn,
  type CellProps,
  type Column,
} from "react-datasheet-grid"
import { EyeIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import {
  saveQuranGroups,
  type QuranGroupRow,
} from "@/app/(main)/quran-groups/actions"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

type Option = { id: string; name: string }

export function QuranGroupGrid({
  initialRows,
  mentors,
  canManage,
}: {
  initialRows: QuranGroupRow[]
  mentors: Option[]
  canManage: boolean
}) {
  const [rows, setRows] = React.useState(initialRows)
  const [saved, setSaved] = React.useState(initialRows)
  const [deletedIds, setDeletedIds] = React.useState<string[]>([])
  const [pending, startTransition] = React.useTransition()
  const dirty =
    deletedIds.length > 0 || JSON.stringify(rows) !== JSON.stringify(saved)
  const columns: Column<QuranGroupRow>[] = [
    {
      ...keyColumn<QuranGroupRow, "name">(
        "name",
        createTextColumn<string>({ continuousUpdates: true })
      ),
      title: "Group Name",
      minWidth: 220,
      disabled: !canManage,
    },
    {
      ...keyColumn<QuranGroupRow, "mentorId">(
        "mentorId",
        mentorColumn(mentors)
      ),
      title: "Mentor",
      minWidth: 220,
      disabled: !canManage,
    },
    {
      component: ({ rowData }) => (
        <span className="w-full px-2 text-center">{rowData.studentCount}</span>
      ),
      title: "Students",
      minWidth: 90,
      disabled: true,
      copyValue: ({ rowData }) => rowData.studentCount,
      pasteValue: ({ rowData }) => rowData,
      deleteValue: ({ rowData }) => rowData,
    },
    {
      component: ActionCell,
      columnData: { canManage },
      title: "Actions",
      minWidth: 100,
      maxWidth: 100,
      disableKeys: true,
      keepFocus: true,
      copyValue: () => null,
      pasteValue: ({ rowData }) => rowData,
      deleteValue: ({ rowData }) => rowData,
    },
  ]
  function change(next: QuranGroupRow[]) {
    const ids = new Set(next.map((row) => row.id))
    setDeletedIds((current) => [
      ...new Set([
        ...current,
        ...rows
          .filter(
            (row) =>
              !ids.has(row.id) &&
              initialRows.some((savedRow) => savedRow.id === row.id)
          )
          .map((row) => row.id),
      ]),
    ])
    setRows(next)
  }
  function save() {
    startTransition(async () => {
      const result = await saveQuranGroups(rows, deletedIds)
      if (result.error) return void toast.error(result.error)
      const next = rows.map((row) => ({
        ...row,
        mentorName:
          mentors.find((mentor) => mentor.id === row.mentorId)?.name ?? "",
      }))
      setRows(next)
      setSaved(next)
      setDeletedIds([])
      toast.success(result.success)
    })
  }
  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle>Tahsin/Tahfidz Group Data</CardTitle>
        {canManage && (
          <CardAction>
            <Button
              onClick={() =>
                setRows((current) => [
                  ...current,
                  {
                    id: crypto.randomUUID(),
                    name: `New Group ${current.length + 1}`,
                    mentorId: "",
                    mentorName: "",
                    studentCount: 0,
                  },
                ])
              }
            >
              <PlusIcon />
              Add group
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="px-0">
        <DataSheetGrid
          className="teacher-grid"
          value={rows}
          onChange={change}
          columns={columns}
          rowKey="id"
          rowHeight={44}
          headerRowHeight={40}
          gutterColumn={false}
          lockRows
          disableContextMenu
          disableExpandSelection
        />
      </CardContent>
      {canManage && (
        <CardFooter className="justify-end">
          <Button onClick={save} disabled={pending || !dirty}>
            {pending ? "Saving..." : "Save changes"}
          </Button>
        </CardFooter>
      )}
    </Card>
  )
}

function mentorColumn(options: Option[]): Column<string, Option[]> {
  return {
    component: MentorCell,
    columnData: options,
    disableKeys: true,
    keepFocus: true,
    deleteValue: () => "",
    copyValue: ({ rowData }) =>
      options.find((o) => o.id === rowData)?.name ?? "",
    pasteValue: ({ rowData, value }) =>
      options.find((o) => o.name.toLowerCase() === value.trim().toLowerCase())
        ?.id ?? rowData,
  }
}
function MentorCell({
  rowData,
  setRowData,
  focus,
  stopEditing,
  columnData,
}: CellProps<string, Option[]>) {
  const label = columnData.find((o) => o.id === rowData)?.name ?? "Not assigned"
  if (!focus) return <span className="mx-2 truncate">{label}</span>
  return (
    <select
      autoFocus
      value={rowData}
      className="h-full w-full bg-background px-2 text-xs"
      onChange={(e) => {
        setRowData(e.target.value)
        stopEditing({ nextRow: false })
      }}
      onBlur={() => stopEditing({ nextRow: false })}
    >
      <option value="">Not assigned</option>
      {columnData.map((o) => (
        <option key={o.id} value={o.id}>
          {o.name}
        </option>
      ))}
    </select>
  )
}
function ActionCell({
  rowData,
  deleteRow,
  columnData,
}: CellProps<QuranGroupRow, { canManage: boolean }>) {
  return (
    <div className="flex w-full justify-center gap-1">
      <Link
        href={`/quran-groups/${rowData.id}`}
        className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
      >
        <EyeIcon />
      </Link>
      {columnData.canManage && (
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() =>
            window.confirm(`Delete ${rowData.name}?`) && deleteRow()
          }
        >
          <Trash2Icon className="text-destructive" />
        </Button>
      )}
    </div>
  )
}
