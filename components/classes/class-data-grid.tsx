"use client"

import * as React from "react"
import Link from "next/link"
import {
  type CellProps,
  type Column,
  createTextColumn,
  DataSheetGrid,
  intColumn,
  keyColumn,
} from "react-datasheet-grid"
import { EyeIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import {
  deleteClass,
  saveClasses,
  type ClassGridRow,
} from "@/app/(main)/classes/actions"
import { DeleteRecordDialog } from "@/components/delete-record-dialog"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getAcademicYearStart } from "@/lib/academic-period"

type Option = { label: string; value: string }
type SelectData = { options: Option[]; emptyLabel?: string }

const cohortYearColumn = intColumn as unknown as Column<number>

export function ClassDataGrid({
  initialClasses,
  teachers,
  canManage,
}: {
  initialClasses: ClassGridRow[]
  teachers: { id: string; name: string }[]
  canManage: boolean
}) {
  const [rows, setRows] = React.useState(initialClasses)
  const [savedRows, setSavedRows] = React.useState(initialClasses)
  const [deleteTarget, setDeleteTarget] = React.useState<ClassGridRow | null>(
    null
  )
  const [pending, startTransition] = React.useTransition()
  const isDirty = JSON.stringify(rows) !== JSON.stringify(savedRows)
  const teacherOptions = teachers.map((teacher) => ({
    value: teacher.id,
    label: teacher.name,
  }))
  const columns: Column<ClassGridRow>[] = [
    {
      ...keyColumn<ClassGridRow, "name">(
        "name",
        createTextColumn<string>({ continuousUpdates: true })
      ),
      title: "Class Name",
      minWidth: 200,
      disabled: !canManage,
    },
    {
      ...keyColumn<ClassGridRow, "cohortYear">("cohortYear", cohortYearColumn),
      title: "Cohort Year",
      minWidth: 130,
      disabled: !canManage,
    },
    {
      ...keyColumn<ClassGridRow, "homeroomTeacherId">(
        "homeroomTeacherId",
        selectColumn({ options: teacherOptions, emptyLabel: "Not assigned" })
      ),
      title: "Homeroom Teacher",
      minWidth: 220,
      disabled: !canManage,
    },
    {
      component: ({ rowData }) => (
        <span className="w-full px-2 text-center">{rowData.studentCount}</span>
      ),
      title: "Students",
      minWidth: 90,
      maxWidth: 110,
      disabled: true,
      copyValue: ({ rowData }) => rowData.studentCount,
      pasteValue: ({ rowData }) => rowData,
      deleteValue: ({ rowData }) => rowData,
    },
    {
      component: ActionsCell,
      columnData: { canManage, requestDelete: setDeleteTarget },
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

  function addClass() {
    const names = new Set(rows.map((row) => row.name))
    let name = "New Class"
    let suffix = 2
    while (names.has(name)) name = `New Class ${suffix++}`
    const now = new Date()
    setRows((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        name,
        cohortYear: getAcademicYearStart(now.getFullYear(), now.getMonth() + 1),
        homeroomTeacherId: "",
        homeroomTeacher: "",
        studentCount: 0,
      },
    ])
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      try {
        if (savedRows.some((row) => row.id === id)) {
          const result = await deleteClass(id)
          if (result.error) return void toast.error(result.error)
        }
        setRows((current) => current.filter((row) => row.id !== id))
        setSavedRows((current) => current.filter((row) => row.id !== id))
        setDeleteTarget(null)
        toast.success("Class deleted.")
      } catch {
        toast.error("Could not delete class.")
      }
    })
  }

  function handleSave() {
    startTransition(async () => {
      const result = await saveClasses(rows)
      if (result.error) return void toast.error(result.error)
      const saved = rows.map((row) => ({
        ...row,
        homeroomTeacher:
          teachers.find((teacher) => teacher.id === row.homeroomTeacherId)
            ?.name ?? "",
      }))
      setRows(saved)
      setSavedRows(saved)
      toast.success(result.success)
    })
  }

  return (
    <Card>
      <DeleteRecordDialog
        record={deleteTarget}
        kind="class"
        pending={pending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      >
        Linked academic reports and class memberships will be removed. Student
        records will not be deleted.
      </DeleteRecordDialog>
      <CardHeader className="border-b">
        <CardTitle>Class Data</CardTitle>
        {canManage && (
          <CardAction>
            <Button onClick={addClass} disabled={pending}>
              <PlusIcon />
              Add class
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="px-0">
        <DataSheetGrid
          className="teacher-grid"
          value={rows}
          onChange={setRows}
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
          <Button onClick={handleSave} disabled={pending || !isDirty}>
            {pending ? "Saving..." : "Save changes"}
          </Button>
        </CardFooter>
      )}
    </Card>
  )
}

function SelectCell({
  rowData,
  setRowData,
  focus,
  stopEditing,
  columnData,
}: CellProps<string, SelectData>) {
  const label =
    columnData.options.find((option) => option.value === rowData)?.label ??
    columnData.emptyLabel ??
    rowData
  if (!focus) return <span className="mx-2 truncate">{label}</span>

  return (
    <select
      autoFocus
      value={rowData}
      className="h-full w-full bg-background px-2 text-xs outline-none"
      onChange={(event) => {
        setRowData(event.target.value)
        stopEditing({ nextRow: false })
      }}
      onBlur={() => stopEditing({ nextRow: false })}
    >
      {columnData.emptyLabel && (
        <option value="">{columnData.emptyLabel}</option>
      )}
      {columnData.options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}

function selectColumn(columnData: SelectData): Column<string, SelectData> {
  return {
    component: SelectCell,
    columnData,
    disableKeys: true,
    keepFocus: true,
    deleteValue: () => "",
    copyValue: ({ rowData }) =>
      columnData.options.find((option) => option.value === rowData)?.label ??
      "",
    pasteValue: ({ rowData, value }) =>
      columnData.options.find(
        (option) => option.label.toLowerCase() === value.trim().toLowerCase()
      )?.value ?? rowData,
  }
}

function ActionsCell({
  rowData,
  columnData,
}: CellProps<
  ClassGridRow,
  { canManage: boolean; requestDelete: (row: ClassGridRow) => void }
>) {
  return (
    <div className="flex w-full justify-center gap-1">
      <Link
        href={`/classes/${rowData.id}`}
        aria-label={`View ${rowData.name}`}
        className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
      >
        <EyeIcon />
      </Link>
      {columnData.canManage && (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Delete ${rowData.name}`}
          onClick={() => columnData.requestDelete(rowData)}
        >
          <Trash2Icon className="text-destructive" />
        </Button>
      )}
    </div>
  )
}
