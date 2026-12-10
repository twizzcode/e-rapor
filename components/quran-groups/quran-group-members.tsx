"use client"

import * as React from "react"
import Link from "next/link"
import {
  DataSheetGrid,
  type CellProps,
  type Column,
} from "react-datasheet-grid"
import {
  CheckIcon,
  ChevronsUpDownIcon,
  Trash2Icon,
  UserPlusIcon,
} from "lucide-react"
import { toast } from "sonner"

import {
  addQuranGroupMembers,
  removeQuranGroupMember,
} from "@/app/(main)/quran-groups/actions"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

type Student = {
  id: string
  name: string
  nis: string | null
  nisn?: string | null
  className: string | null
}

export function QuranGroupMembers({
  groupId,
  groupName,
  initialMembers,
  initialAvailableStudents,
  canManage,
}: {
  groupId: string
  groupName: string
  initialMembers: Student[]
  initialAvailableStudents: Student[]
  canManage: boolean
}) {
  const [members, setMembers] = React.useState(initialMembers)
  const [availableStudents, setAvailableStudents] = React.useState(
    initialAvailableStudents
  )
  const [pickerOpen, setPickerOpen] = React.useState(false)
  const [search, setSearch] = React.useState("")
  const [selectedIds, setSelectedIds] = React.useState<string[]>([])
  const [pending, startTransition] = React.useTransition()
  const normalizedSearch = search.trim().toLocaleLowerCase("id")
  const filteredStudents = normalizedSearch
    ? availableStudents
        .map((student) => ({
          student,
          relevance: relevance(student, normalizedSearch),
        }))
        .filter((row) => row.relevance !== null)
        .sort(
          (a, b) =>
            a.relevance! - b.relevance! ||
            a.student.name.localeCompare(b.student.name)
        )
        .map((row) => row.student)
    : availableStudents.filter((student) => selectedIds.includes(student.id))

  function add(event: React.FormEvent) {
    event.preventDefault()
    if (!selectedIds.length)
      return void toast.error("Select at least one student.")
    startTransition(async () => {
      const result = await addQuranGroupMembers(groupId, selectedIds)
      if (result.error) return void toast.error(result.error)
      const selected = new Set(selectedIds)
      setMembers((current) => [
        ...current,
        ...availableStudents.filter((student) => selected.has(student.id)),
      ])
      setAvailableStudents((current) =>
        current.filter((student) => !selected.has(student.id))
      )
      setSelectedIds([])
      setSearch("")
      setPickerOpen(false)
      toast.success(result.success)
    })
  }

  function remove(member: Student) {
    if (!window.confirm(`Remove ${member.name} from this group?`)) return
    startTransition(async () => {
      const result = await removeQuranGroupMember(groupId, member.id)
      if (result.error) return void toast.error(result.error)
      setMembers((current) =>
        current.filter((student) => student.id !== member.id)
      )
      setAvailableStudents((current) =>
        [...current, member].sort((a, b) => a.name.localeCompare(b.name))
      )
      toast.success(result.success)
    })
  }

  const columns: Column<Student>[] = [
    {
      component: ({ rowIndex }) => (
        <span className="w-full px-2 text-center text-muted-foreground">
          {rowIndex + 1}
        </span>
      ),
      title: "No.",
      minWidth: 56,
      maxWidth: 56,
      disabled: true,
      copyValue: ({ rowIndex }) => String(rowIndex + 1),
      pasteValue: ({ rowData }) => rowData,
      deleteValue: ({ rowData }) => rowData,
    },
    {
      component: ({ rowData }) => (
        <Link
          href={`/students/${rowData.id}`}
          className="mx-2 truncate underline-offset-4 hover:underline"
        >
          {rowData.name}
        </Link>
      ),
      title: "Student Name",
      minWidth: 240,
      disabled: true,
      copyValue: ({ rowData }) => rowData.name,
      pasteValue: ({ rowData }) => rowData,
      deleteValue: ({ rowData }) => rowData,
    },
    readonly((student) => student.nis, "NIS", 140),
    readonly((student) => student.className, "School Class", 160),
    {
      component: ActionsCell,
      columnData: { canManage, pending, remove },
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

  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle>
          {groupName} Members ({members.length})
        </CardTitle>
        {canManage && (
          <form onSubmit={add} className="mt-3 flex flex-col gap-2 sm:flex-row">
            <Popover
              open={pickerOpen}
              onOpenChange={(open) => {
                setPickerOpen(open)
                if (!open) setSearch("")
              }}
            >
              <PopoverTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={pickerOpen}
                    className="w-full justify-between font-normal sm:w-96"
                    disabled={pending || !availableStudents.length}
                  />
                }
              >
                <span className="truncate">
                  {selectedIds.length
                    ? `${selectedIds.length} student${selectedIds.length === 1 ? "" : "s"} selected`
                    : availableStudents.length
                      ? "Search students by name, NIS, NISN, or class"
                      : "No students without a group"}
                </span>
                <ChevronsUpDownIcon className="opacity-50" />
              </PopoverTrigger>
              <PopoverContent align="start" className="w-(--anchor-width) p-0">
                <div className="border-b p-2">
                  <Input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search name, NIS, NISN, or class..."
                    autoFocus
                  />
                </div>
                <div className="max-h-72 overflow-y-auto p-1">
                  {filteredStudents.map((student) => {
                    const selected = selectedIds.includes(student.id)
                    return (
                      <button
                        key={student.id}
                        type="button"
                        aria-pressed={selected}
                        className="flex w-full items-center gap-2 px-2 py-2 text-left text-xs hover:bg-accent hover:text-accent-foreground"
                        onClick={() =>
                          setSelectedIds((current) =>
                            selected
                              ? current.filter((id) => id !== student.id)
                              : [...current, student.id]
                          )
                        }
                      >
                        <span
                          className={cn(
                            "flex size-4 shrink-0 items-center justify-center border",
                            selected &&
                              "border-primary bg-primary text-primary-foreground"
                          )}
                        >
                          {selected && <CheckIcon className="size-3" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate">{student.name}</span>
                          <span className="block truncate text-muted-foreground">
                            NIS {student.nis ?? "—"}
                            {student.nisn ? ` · NISN ${student.nisn}` : ""}
                            {student.className ? ` · ${student.className}` : ""}
                          </span>
                        </span>
                      </button>
                    )
                  })}
                  {!filteredStudents.length && (
                    <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                      {normalizedSearch
                        ? "No students found."
                        : "Search to find students."}
                    </p>
                  )}
                </div>
              </PopoverContent>
            </Popover>
            <Button type="submit" disabled={pending || !selectedIds.length}>
              <UserPlusIcon />
              {pending
                ? "Adding..."
                : selectedIds.length
                  ? `Add ${selectedIds.length} member${selectedIds.length === 1 ? "" : "s"}`
                  : "Add members"}
            </Button>
          </form>
        )}
      </CardHeader>
      <CardContent className="px-0">
        {members.length ? (
          <DataSheetGrid
            className="teacher-grid"
            value={members}
            onChange={() => undefined}
            columns={columns}
            rowKey="id"
            rowHeight={44}
            headerRowHeight={40}
            gutterColumn={false}
            lockRows
            disableContextMenu
            disableExpandSelection
          />
        ) : (
          <p className="px-4 py-12 text-center text-xs text-muted-foreground">
            No students in this group.
          </p>
        )}
      </CardContent>
    </Card>
  )
}

function relevance(student: Student, search: string) {
  const values = [
    student.name,
    student.nis ?? "",
    student.nisn ?? "",
    student.className ?? "",
  ].map((value) => value.toLocaleLowerCase("id"))
  if (values.some((value) => value === search)) return 0
  if (values.some((value) => value.startsWith(search))) return 1
  if (
    values.some((value) =>
      value.split(/\s+/).some((word) => word.startsWith(search))
    )
  )
    return 2
  return values.some((value) => value.includes(search)) ? 3 : null
}
function readonly(
  value: (student: Student) => string | null,
  title: string,
  minWidth: number
): Column<Student> {
  return {
    component: ({ rowData }) => (
      <span className="mx-2 truncate">{value(rowData) || "—"}</span>
    ),
    title,
    minWidth,
    disabled: true,
    copyValue: ({ rowData }) => value(rowData) ?? "",
    pasteValue: ({ rowData }) => rowData,
    deleteValue: ({ rowData }) => rowData,
  }
}
function ActionsCell({
  rowData,
  columnData,
}: CellProps<
  Student,
  { canManage: boolean; pending: boolean; remove: (student: Student) => void }
>) {
  return (
    <div className="flex w-full justify-center">
      {columnData.canManage ? (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Remove ${rowData.name}`}
          title="Remove from group"
          disabled={columnData.pending}
          onClick={() => columnData.remove(rowData)}
        >
          <Trash2Icon className="text-destructive" />
        </Button>
      ) : (
        <Link
          href={`/students/${rowData.id}`}
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          View
        </Link>
      )}
    </div>
  )
}
