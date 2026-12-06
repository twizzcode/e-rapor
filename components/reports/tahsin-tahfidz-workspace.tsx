"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  type CellProps,
  type Column,
  createTextColumn,
  DataSheetGrid,
  intColumn,
  keyColumn,
} from "react-datasheet-grid"
import { FileDownIcon } from "lucide-react"
import {
  canLeaveReport,
  changedReportRows,
  ReportAutosaveStatus,
  useReportAutosave,
} from "./report-autosave"

import {
  saveTahsinTahfidzReports,
  type BulkTahsinTahfidzReportRow,
} from "@/app/(main)/reports/tahsin-tahfidz/actions"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { TahsinTahfidzWeek } from "@/db/schema"
import { totalTahfidzLines } from "@/lib/tahsin-tahfidz"

type StudentReport = BulkTahsinTahfidzReportRow & {
  name: string
  saved: boolean
}

type GridRow = {
  studentId: string
  name: string
  levelCategory: string
  dateRange: string
  tahfidzLines: number | null
  murojaahPages: number | null
  tahsinPages: number | null
  grade: string
  targetAchievement: string
  overallPerformance: string
  totalLines: number | null
  teacherNotes: string
  recommendation: string
}

type Option = { id: string; name: string }
type Tab = "summary" | "notes" | `week-${number}`

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]

export function TahsinTahfidzWorkspace({
  groups,
  initialGroupId,
  initialTeacherId,
  initialSemester,
  initialMonth,
  initialYear,
  initialGroupName,
  initialStudents,
  canManage,
}: {
  groups: (Option & { mentorId: string | null })[]
  initialGroupId: string
  initialTeacherId: string
  initialSemester: string
  initialMonth: string
  initialYear: string
  initialGroupName: string
  initialStudents: StudentReport[]
  canManage: boolean
}) {
  const router = useRouter()
  const [groupId, setGroupId] = React.useState(initialGroupId)
  const [teacherId, setTeacherId] = React.useState(initialTeacherId)
  const [month, setMonth] = React.useState(initialMonth)
  const [year, setYear] = React.useState(initialYear)
  const [students, setStudents] = React.useState(initialStudents)
  const [activeTab, setActiveTab] = React.useState<Tab>("week-1")
  const canSave = canManage && Boolean(initialGroupId && initialTeacherId)
  const autosave = useReportAutosave(students, canManage, (draft, saved) => {
    if (!canSave)
      return Promise.resolve({ error: "Assign an active mentor first." })
    return saveTahsinTahfidzReports({
      groupId: initialGroupId,
      teacherId: initialTeacherId,
      semester: Number(initialSemester),
      month: Number(initialMonth),
      year: Number(initialYear),
      reports: changedReportRows(draft, saved).map(
        ({
          studentId,
          levelCategory,
          weeks,
          targetAchievement,
          overallPerformance,
          teacherNotes,
          recommendation,
        }) => ({
          studentId,
          levelCategory,
          weeks,
          targetAchievement,
          overallPerformance,
          teacherNotes,
          recommendation,
        })
      ),
    })
  })

  function setupUrl(exportReport = false) {
    const params = new URLSearchParams({
      groupId,
      teacherId,
      month,
      year,
    })
    return exportReport
      ? `/reports/tahsin-tahfidz/export?${params}`
      : `/reports/tahsin-tahfidz?${params}`
  }

  function requestNavigation(url: string) {
    if (canLeaveReport()) router.push(url)
  }

  function applyFilters(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (groupId) requestNavigation(setupUrl())
  }

  function updateWeek(weekIndex: number, rows: GridRow[]) {
    const rowsById = new Map(rows.map((row) => [row.studentId, row]))
    setStudents((current) =>
      current.map((student) => {
        const row = rowsById.get(student.studentId)
        if (!row) return student
        const weeks = [...student.weeks]
        weeks[weekIndex] = {
          dateRange: row.dateRange,
          tahfidzLines: row.tahfidzLines,
          murojaahPages: row.murojaahPages,
          tahsinPages: row.tahsinPages,
          grade: row.grade as TahsinTahfidzWeek["grade"],
        }
        return { ...student, weeks }
      })
    )
  }

  function updateSummary(rows: GridRow[]) {
    const rowsById = new Map(rows.map((row) => [row.studentId, row]))
    setStudents((current) =>
      current.map((student) => {
        const row = rowsById.get(student.studentId)
        return row
          ? {
              ...student,
              levelCategory: row.levelCategory,
              targetAchievement: row.targetAchievement,
              overallPerformance: row.overallPerformance,
            }
          : student
      })
    )
  }

  function updateNotes(rows: GridRow[]) {
    const rowsById = new Map(rows.map((row) => [row.studentId, row]))
    setStudents((current) =>
      current.map((student) => ({
        ...student,
        teacherNotes:
          rowsById.get(student.studentId)?.teacherNotes.slice(0, 1200) ??
          student.teacherNotes,
        recommendation:
          rowsById.get(student.studentId)?.recommendation.slice(0, 1200) ??
          student.recommendation,
      }))
    )
  }

  const weekIndex = activeTab.startsWith("week-")
    ? Number(activeTab.slice(5)) - 1
    : -1
  const weekRows = weekIndex >= 0 ? toWeekRows(students, weekIndex) : []
  const period = `${months[Number(initialMonth) - 1]} ${initialYear}`

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Monthly Tahsin/Tahfidz Report
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Input weekly Tahsin and Tahfidz progress by learning group, then
            export one A4 page per student.
          </p>
        </div>
        {canManage && students.length > 0 && (canSave || autosave.dirty) && (
          <ReportAutosaveStatus {...autosave} />
        )}
      </div>

      <Card>
        <CardHeader className="border-b">
          <CardTitle>Report Setup</CardTitle>
          <CardDescription>
            Choose Tahsin/Tahfidz group and period. Mentor and students follow
            group membership.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={applyFilters}>
            <FieldGroup className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <SetupSelect
                label="Tahsin/Tahfidz Group"
                value={groupId}
                options={groups.map((group) => ({
                  value: group.id,
                  label: group.name,
                }))}
                onChange={(value) => {
                  setGroupId(value)
                  setTeacherId(
                    groups.find((group) => group.id === value)?.mentorId ?? ""
                  )
                }}
              >
                {groups.map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.name}
                  </SelectItem>
                ))}
              </SetupSelect>
              <SetupSelect
                label="Month"
                value={month}
                onChange={setMonth}
                options={months.map((name, index) => ({
                  value: String(index + 1),
                  label: name,
                }))}
              >
                {months.map((name, index) => (
                  <SelectItem key={name} value={String(index + 1)}>
                    {name}
                  </SelectItem>
                ))}
              </SetupSelect>
              <SetupSelect
                label="Year"
                value={year}
                onChange={setYear}
                options={[2025, 2026, 2027, 2028].map((option) => ({
                  value: String(option),
                  label: String(option),
                }))}
              >
                {[2025, 2026, 2027, 2028].map((option) => (
                  <SelectItem key={option} value={String(option)}>
                    {option}
                  </SelectItem>
                ))}
              </SetupSelect>
              <div className="flex gap-2 sm:col-span-2 xl:col-span-3">
                <Button type="submit" disabled={!groupId}>
                  Show input table
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={!groupId || !teacherId}
                  onClick={() => requestNavigation(setupUrl(true))}
                >
                  <FileDownIcon />
                  Export report
                </Button>
              </div>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>

      {initialGroupId && (
        <div className="flex flex-col gap-4">
          <div>
            <h2 className="font-heading text-lg font-medium">
              {initialGroupName}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {period} · Semester {initialSemester} · {students.length} students
            </p>
          </div>
          {!initialTeacherId && (
            <p className="border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-300">
              Assign an active mentor to this group before saving or exporting
              reports.
            </p>
          )}
          <div
            role="tablist"
            aria-label="Tahsin Tahfidz report sections"
            className="flex w-fit max-w-full overflow-x-auto border bg-muted/40 p-1"
          >
            {[1, 2, 3, 4].map((week) => (
              <TabButton
                key={week}
                active={activeTab === `week-${week}`}
                onClick={() => setActiveTab(`week-${week}`)}
              >
                Week {week}
              </TabButton>
            ))}
            <TabButton
              active={activeTab === "summary"}
              onClick={() => setActiveTab("summary")}
            >
              Summary
            </TabButton>
            <TabButton
              active={activeTab === "notes"}
              onClick={() => setActiveTab("notes")}
            >
              Teacher Notes
            </TabButton>
          </div>

          {weekIndex >= 0 && (
            <GridCard
              title={`Week ${weekIndex + 1} Achievement`}
              description="Enter date range, Tahfidz lines, Murojaah pages, Tahsin pages, and grade."
            >
              <TahsinGrid
                rows={weekRows}
                columns={weekColumns(canManage)}
                onChange={(rows) => updateWeek(weekIndex, rows)}
              />
            </GridCard>
          )}
          {activeTab === "summary" && (
            <GridCard
              title="Four-Week Summary"
              description="Select level, target achievement, overall performance, and report date."
            >
              <TahsinGrid
                rows={toSummaryRows(students)}
                columns={summaryColumns(canManage)}
                onChange={updateSummary}
              />
            </GridCard>
          )}
          {activeTab === "notes" && (
            <GridCard
              title="Teacher Notes"
              description="Write Tahsin and Tahfidz progress notes and recommendations for each student (maximum 1,200 characters each)."
            >
              <TahsinGrid
                rows={toNotesRows(students)}
                columns={notesColumns(canManage)}
                onChange={updateNotes}
                rowHeight={68}
              />
            </GridCard>
          )}
          {students.length === 0 && (
            <p className="border p-6 text-center text-sm text-muted-foreground">
              No students in this Tahsin/Tahfidz group.
            </p>
          )}
        </div>
      )}
    </>
  )
}

function SetupSelect({
  label,
  value,
  onChange,
  options,
  children,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options?: { value: string; label: string }[]
  children: React.ReactNode
}) {
  const id = React.useId()
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        value={value || null}
        onValueChange={(next) => next && onChange(next)}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder={`Select ${label.toLowerCase()}`}>
            {value
              ? (options?.find((option) => option.value === value)?.label ??
                value)
              : `Select ${label.toLowerCase()}`}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>{children}</SelectContent>
      </Select>
    </Field>
  )
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className="shrink-0 px-4 py-2 text-xs font-medium text-muted-foreground aria-selected:bg-background aria-selected:text-foreground aria-selected:shadow-sm"
    >
      {children}
    </button>
  )
}

function GridCard({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <Card role="tabpanel">
      <CardHeader className="border-b">
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="px-0">{children}</CardContent>
    </Card>
  )
}

function TahsinGrid({
  rows,
  columns,
  onChange,
  rowHeight = 44,
}: {
  rows: GridRow[]
  columns: Column<GridRow>[]
  onChange: (rows: GridRow[]) => void
  rowHeight?: number
}) {
  return (
    <DataSheetGrid
      className="teacher-grid report-input-grid"
      value={rows}
      onChange={onChange}
      columns={columns}
      rowKey="studentId"
      rowHeight={rowHeight}
      headerRowHeight={44}
      gutterColumn={false}
      lockRows
      disableContextMenu
    />
  )
}

function studentColumn(): Column<GridRow> {
  return {
    ...keyColumn<GridRow, "name">("name", createTextColumn<string>()),
    title: "Student",
    minWidth: 220,
    disabled: true,
  }
}

function weekColumns(canManage: boolean): Column<GridRow>[] {
  return [
    studentColumn(),
    textColumn("dateRange", "Date Range", 180, canManage),
    numberColumn("tahfidzLines", "Tahfidz Total Lines", canManage),
    numberColumn("murojaahPages", "Murojaah (Page)", canManage),
    numberColumn("tahsinPages", "Tahsin (Page)", canManage),
    selectKeyColumn("grade", "Grade", ["A", "B", "PB"], canManage, 110),
  ]
}

function summaryColumns(canManage: boolean): Column<GridRow>[] {
  return [
    studentColumn(),
    selectKeyColumn(
      "levelCategory",
      "Level Category",
      ["Advanced", "Intermediate", "Basic"],
      canManage,
      170
    ),
    {
      ...keyColumn<GridRow, "totalLines">("totalLines", intColumn),
      title: "Total Lines Memorized",
      minWidth: 180,
      disabled: true,
    },
    selectKeyColumn(
      "targetAchievement",
      "Target Achievement",
      ["Meets Target", "Above Target", "Below Target"],
      canManage,
      190
    ),
    selectKeyColumn(
      "overallPerformance",
      "Overall Performance",
      ["A", "B", "PB"],
      canManage,
      180
    ),
  ]
}

function notesColumns(canManage: boolean): Column<GridRow>[] {
  return [
    studentColumn(),
    textColumn("teacherNotes", "Teacher Notes", 520, canManage),
    textColumn("recommendation", "Recommendation", 520, canManage),
  ]
}

function textColumn(
  key: "dateRange" | "teacherNotes" | "recommendation",
  title: string,
  minWidth: number,
  canManage: boolean
): Column<GridRow> {
  return {
    ...keyColumn<GridRow, typeof key>(
      key,
      createTextColumn<string>({ continuousUpdates: true })
    ),
    title,
    minWidth,
    disabled: !canManage,
  }
}

function numberColumn(
  key: "tahfidzLines" | "murojaahPages" | "tahsinPages",
  title: string,
  canManage: boolean
): Column<GridRow> {
  return {
    ...keyColumn<GridRow, typeof key>(key, intColumn),
    title,
    minWidth: 155,
    disabled: !canManage,
  }
}

function selectKeyColumn(
  key: "grade" | "levelCategory" | "targetAchievement" | "overallPerformance",
  title: string,
  options: string[],
  canManage: boolean,
  minWidth: number
): Column<GridRow> {
  return {
    ...keyColumn<GridRow, typeof key>(key, {
      component: SelectCell,
      columnData: options,
      disableKeys: true,
      keepFocus: true,
      deleteValue: () => "",
      copyValue: ({ rowData }) => rowData ?? "",
      pasteValue: ({ rowData, value }) =>
        options.find(
          (option) => option.toLowerCase() === value.trim().toLowerCase()
        ) ?? rowData,
    }),
    title,
    minWidth,
    disabled: !canManage,
  }
}

function SelectCell({
  rowData,
  setRowData,
  columnData,
  focus,
  stopEditing,
}: CellProps<string, string[]>) {
  if (!focus) return <span className="mx-2 truncate">{rowData}</span>
  return (
    <select
      autoFocus
      value={rowData ?? ""}
      className="h-full w-full bg-background px-2 text-xs outline-none"
      onChange={(event) => {
        setRowData(event.target.value)
        stopEditing({ nextRow: false })
      }}
      onBlur={() => stopEditing({ nextRow: false })}
    >
      <option value="">Select</option>
      {columnData.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  )
}

function blankGridRow(student: StudentReport): GridRow {
  return {
    studentId: student.studentId,
    name: student.name,
    levelCategory: "",
    dateRange: "",
    tahfidzLines: null,
    murojaahPages: null,
    tahsinPages: null,
    grade: "",
    targetAchievement: "",
    overallPerformance: "",
    totalLines: null,
    teacherNotes: "",
    recommendation: "",
  }
}

function toWeekRows(students: StudentReport[], weekIndex: number) {
  return students.map((student) => ({
    ...blankGridRow(student),
    ...student.weeks[weekIndex],
  }))
}

function toSummaryRows(students: StudentReport[]) {
  return students.map((student) => ({
    ...blankGridRow(student),
    levelCategory: student.levelCategory,
    totalLines: totalTahfidzLines(student.weeks),
    targetAchievement: student.targetAchievement,
    overallPerformance: student.overallPerformance,
  }))
}

function toNotesRows(students: StudentReport[]) {
  return students.map((student) => ({
    ...blankGridRow(student),
    teacherNotes: student.teacherNotes,
    recommendation: student.recommendation,
  }))
}
