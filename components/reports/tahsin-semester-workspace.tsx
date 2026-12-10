"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { ChevronDownIcon, FileDownIcon, Trash2Icon } from "lucide-react"
import {
  createTextColumn,
  DataSheetGrid,
  intColumn,
  keyColumn,
  type CellProps,
  type Column,
} from "react-datasheet-grid"

import { reportDateColumn } from "./report-date-picker"
import { saveTahsinSemesterReports } from "@/app/(main)/reports/tahsin-tahfidz-semester/actions"
import {
  canLeaveReport,
  changedReportRows,
  ReportAutosaveStatus,
  useReportAutosave,
} from "./report-autosave"
import {
  AlertDialog,
  AlertDialogActionButton,
  AlertDialogCancelButton,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { TahsinSemesterPayload } from "@/db/schema"
import {
  adabAspects,
  adabGrades,
  adabRemarksMaxLength,
  predicate,
  tahsinDomains,
  visibleExamJuz,
} from "@/lib/tahsin-semester"
import {
  applyReportComments,
  assessmentAverage,
  commentGrades,
} from "@/lib/tahsin-comment-bank"
import {
  descendingJuz,
  juzVerseRange,
  searchJuzSurahs,
  type QuranSurah,
} from "@/lib/quran-juz"

type StudentReport = {
  id: string
  name: string
  nis: string | null
  className: string
  payload: TahsinSemesterPayload
  saved: boolean
}
type TahsinRow = {
  key: string
  number: number
  domain: string
  score: number | null
  predicate: string
  description: string
}
export function TahsinSemesterWorkspace({
  groups,
  groupId: initialGroupId,
  academicYear: initialYear,
  semester: initialSemester,
  students,
  surahs,
  comments,
  canManage,
}: {
  groups: { id: string; name: string }[]
  groupId: string
  academicYear: number
  semester: number
  students: StudentReport[]
  surahs: QuranSurah[]
  comments: Record<string, string>
  canManage: boolean
}) {
  const router = useRouter()
  const [groupId, setGroupId] = React.useState(initialGroupId)
  const [year, setYear] = React.useState(String(initialYear))
  const [semester, setSemester] = React.useState(String(initialSemester))
  const [selectedId, setSelectedId] = React.useState(students[0]?.id ?? "")
  const [rows, setRows] = React.useState(() =>
    canManage
      ? students.map((row) => ({
          ...row,
          payload: applyReportComments(comments, row.payload),
        }))
      : students
  )
  const [activeTab, setActiveTab] = React.useState<
    "tahsin" | "tahfidz" | "adab" | "remarks"
  >("tahsin")
  const autosave = useReportAutosave(
    rows,
    canManage,
    (draft, saved) =>
      saveTahsinSemesterReports({
        groupId: initialGroupId,
        academicYear: initialYear,
        semester: initialSemester,
        reports: changedReportRows(draft, saved).map(({ id, payload }) => ({
          studentId: id,
          payload,
        })),
      }),
    students
  )
  const selected = rows.find((row) => row.id === selectedId)
  function setup() {
    if (!canLeaveReport()) return
    router.push(
      `/reports/tahsin-tahfidz-semester?groupId=${groupId}&academicYear=${year}&semester=${semester}`
    )
  }
  function update(patch: Partial<TahsinSemesterPayload>) {
    setRows((current) =>
      current.map((row) =>
        row.id === selectedId
          ? {
              ...row,
              payload: applyReportComments(
                comments,
                { ...row.payload, ...patch },
                row.payload
              ),
            }
          : row
      )
    )
  }
  function updateTahsin(next: TahsinRow[]) {
    update({
      tahsin: Object.fromEntries(
        next.map((row) => [
          row.key,
          {
            score:
              row.score === null ? null : Math.max(0, Math.min(100, row.score)),
            description: row.description,
          },
        ])
      ),
    })
  }
  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Semester Tahsin/Tahfidz Report
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Assess Tahsin, Tahfidz, Adab, and mentor remarks by Qur&apos;an
            learning group.
          </p>
        </div>
        {selected && canManage && <ReportAutosaveStatus {...autosave} />}
      </div>
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Report Setup</CardTitle>
          <CardDescription>
            Select an independent Tahsin/Tahfidz group and academic period.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <SelectField
              label="Tahsin/Tahfidz Group"
              value={groupId}
              onChange={setGroupId}
              placeholder="Select group"
              options={groups.map((group) => ({
                value: group.id,
                label: group.name,
              }))}
            >
              {groups.map((g) => (
                <SelectItem key={g.id} value={g.id}>
                  {g.name}
                </SelectItem>
              ))}
            </SelectField>
            <Field>
              <FieldLabel htmlFor="academicYear">
                Academic Year Start
              </FieldLabel>
              <Input
                id="academicYear"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                type="number"
                min={2020}
                max={2100}
              />
            </Field>
            <SelectField
              label="Semester"
              value={semester}
              onChange={setSemester}
              placeholder="Semester"
              options={[
                { value: "1", label: "Semester 1" },
                { value: "2", label: "Semester 2" },
              ]}
            >
              <SelectItem value="1">Semester 1</SelectItem>
              <SelectItem value="2">Semester 2</SelectItem>
            </SelectField>
            <div className="flex gap-2 sm:col-span-2 xl:col-span-3">
              <Button onClick={setup} disabled={!groupId}>
                Show input table
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={!groupId}
                onClick={() => {
                  if (!canLeaveReport()) return
                  router.push(
                    `/reports/tahsin-tahfidz-semester/export?${new URLSearchParams({ groupId, academicYear: year, semester })}`
                  )
                }}
              >
                <FileDownIcon />
                Export report
              </Button>
            </div>
          </FieldGroup>
        </CardContent>
      </Card>
      {students.length > 0 && (
        <div className="flex flex-col gap-4">
          <div>
            <h2 className="font-heading text-lg font-medium">
              {groups.find((group) => group.id === initialGroupId)?.name}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Semester {initialSemester} · Academic Year {initialYear}/
              {initialYear + 1} · {students.length} students
            </p>
          </div>
          <Card>
            <CardHeader className="border-b">
              <CardTitle>Select Student</CardTitle>
              <CardDescription>
                Choose one student to complete the semester report.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SelectField
                label="Student"
                value={selectedId}
                onChange={setSelectedId}
                placeholder="Select student"
                options={rows.map((row) => ({
                  value: row.id,
                  label: `${row.name} · ${row.className || "No school class"}`,
                }))}
              >
                {rows.map((row) => (
                  <SelectItem key={row.id} value={row.id}>
                    {row.name} · {row.className || "No school class"}
                  </SelectItem>
                ))}
              </SelectField>
            </CardContent>
          </Card>
          {selected && (
            <>
              <div
                role="tablist"
                aria-label="Tahsin Tahfidz semester report sections"
                className="flex w-fit max-w-full overflow-x-auto border bg-muted/40 p-1"
              >
                {[
                  ["tahsin", "Tahsin Assessment"],
                  ["tahfidz", "Tahfidz Assessment"],
                  ["adab", "Adab Assessment"],
                  ["remarks", "Mentor Remarks"],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === value}
                    onClick={() => setActiveTab(value as typeof activeTab)}
                    className="shrink-0 px-4 py-2 text-xs font-medium text-muted-foreground aria-selected:bg-background aria-selected:text-foreground aria-selected:shadow-sm"
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex flex-col gap-4">
                {activeTab === "tahsin" && (
                  <Card>
                    <CardHeader className="border-b">
                      <CardTitle>A. Tahsin Assessment</CardTitle>
                      <CardDescription>
                        Scores 0–100. Changing a score suggests a description
                        without replacing manual edits.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="px-0">
                      <DataSheetGrid
                        className="teacher-grid report-input-grid"
                        value={toTahsinRows(selected.payload)}
                        onChange={updateTahsin}
                        columns={tahsinColumns(canManage)}
                        rowKey="key"
                        rowHeight={44}
                        headerRowHeight={44}
                        gutterColumn={false}
                        lockRows
                        disableContextMenu
                      />
                    </CardContent>
                  </Card>
                )}
                {activeTab === "adab" && (
                  <Card>
                    <CardHeader className="border-b">
                      <CardTitle>
                        C. ATTITUDE, DISCIPLINE &amp; ETIQUETTE (ADAB) TOWARD
                        THE QUR&apos;AN
                      </CardTitle>
                      <CardDescription>
                        Qur&apos;anic Character &amp; Habit Evaluation
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="px-0">
                      <DataSheetGrid
                        key={selected.id}
                        className="teacher-grid report-input-grid"
                        value={adabAspects.map(([key, aspect], index) => ({
                          key,
                          number: index + 1,
                          aspect,
                          grade: selected.payload.adab?.[key]?.grade ?? "",
                          remarks: selected.payload.adab?.[key]?.remarks ?? "",
                        }))}
                        onChange={(rows) =>
                          update({
                            adab: Object.fromEntries(
                              rows.map(({ key, grade, remarks }) => [
                                key,
                                {
                                  grade,
                                  remarks: remarks.slice(
                                    0,
                                    adabRemarksMaxLength
                                  ),
                                },
                              ])
                            ),
                          })
                        }
                        columns={adabColumns(canManage)}
                        rowKey="key"
                        rowHeight={44}
                        headerRowHeight={44}
                        gutterColumn={false}
                        lockRows
                        disableContextMenu
                      />
                    </CardContent>
                  </Card>
                )}
                {activeTab === "remarks" && (
                  <Card>
                    <CardHeader className="border-b">
                      <CardTitle>D. Mentor Remarks</CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-4">
                      {canManage && (
                        <div className="flex flex-wrap items-end gap-2">
                          <SelectField
                            label="Overall Predicate"
                            value={selected.payload.overallPredicate}
                            onChange={(overallPredicate) =>
                              update({ overallPredicate })
                            }
                            placeholder="Select predicate"
                          >
                            {commentGrades.map(([grade]) => (
                              <SelectItem key={grade} value={grade}>
                                {grade}
                              </SelectItem>
                            ))}
                          </SelectField>
                        </div>
                      )}
                      <TextArea
                        readOnly={!canManage}
                        label="Progress Notes & Commendation"
                        value={selected.payload.mentorNotes}
                        onChange={(v) => update({ mentorNotes: v })}
                      />
                      <TextArea
                        readOnly={!canManage}
                        label="Home Support Recommendation"
                        value={selected.payload.homeSupport}
                        onChange={(v) => update({ homeSupport: v })}
                      />
                    </CardContent>
                  </Card>
                )}
                {activeTab === "tahfidz" && (
                  <TahfidzAssessment
                    key={selected.id}
                    payload={selected.payload}
                    surahs={surahs}
                    onChange={update}
                    canManage={canManage}
                  />
                )}
              </div>
            </>
          )}
        </div>
      )}
      {initialGroupId && !students.length && (
        <p className="border p-8 text-center text-sm text-muted-foreground">
          No students in this Tahsin/Tahfidz group.
        </p>
      )}
    </>
  )
}
function SelectField({
  label,
  value,
  onChange,
  placeholder,
  options,
  children,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder: string
  options?: { value: string; label: string }[]
  children: React.ReactNode
}) {
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <Select value={value || null} onValueChange={(v) => v && onChange(v)}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder={placeholder}>
            {value
              ? (options?.find((option) => option.value === value)?.label ??
                value)
              : placeholder}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>{children}</SelectContent>
      </Select>
    </Field>
  )
}
function TextArea({
  label,
  value,
  onChange,
  readOnly,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  readOnly: boolean
}) {
  const id = React.useId()
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <textarea
        id={id}
        readOnly={readOnly}
        maxLength={3000}
        rows={5}
        className="min-h-24 border bg-background p-2 text-sm"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  )
}

function TahfidzAssessment({
  payload,
  surahs,
  onChange,
  canManage,
}: {
  payload: TahsinSemesterPayload
  surahs: QuranSurah[]
  onChange: (patch: Partial<TahsinSemesterPayload>) => void
  canManage: boolean
}) {
  const [search, setSearch] = React.useState("")
  const [surahToRemove, setSurahToRemove] = React.useState<DailyRow | null>(
    null
  )
  const entries = payload.dailyMemorization
  const results = searchJuzSurahs(surahs, search)
  const juzWithEntries = descendingJuz.filter((juz) =>
    entries.some((row) => row.juz === juz)
  )

  function addSurah(juz: number, surah: QuranSurah) {
    if (
      entries.some((row) => row.juz === juz && row.surahNumber === surah.nomor)
    )
      return
    onChange({
      dailyMemorization: [
        ...entries,
        {
          juz,
          surahNumber: surah.nomor,
          surahName: surah.namaLatin,
          verseRange: juzVerseRange(surah, juz),
          status: "",
          fluency: null,
          tajwid: null,
          remarks: "",
        },
      ],
    })
  }
  const selectedExamJuz = visibleExamJuz(payload)
  const exams = descendingJuz.map((juz) => {
    return (
      payload.exams.find((exam) => exam.juz === juz) ?? {
        juz,
        examDate: "",
        fluency: null,
        tajwid: null,
        corrections: null,
        status: "",
        remarks: "",
      }
    )
  })

  function updateDaily(juz: number, next: DailyRow[]) {
    const other = entries.filter((row) => row.juz !== juz)
    onChange({
      dailyMemorization: [
        ...other,
        ...next.map((row) => ({
          juz: row.juz,
          surahNumber: row.surahNumber,
          surahName: row.surahName,
          verseRange: row.verseRange,
          status: row.status,
          fluency: row.fluency,
          tajwid: row.tajwid,
          remarks: row.remarks,
        })),
      ],
    })
  }
  function updateExams(next: ExamRow[]) {
    onChange({
      exams: exams.map((exam) => {
        const row = next.find((row) => row.juz === exam.juz)
        if (!row) return exam
        return {
          juz: row.juz,
          examDate: row.examDate,
          fluency: row.fluency,
          tajwid: row.tajwid,
          corrections: row.corrections,
          status: row.status,
          remarks: row.remarks,
        }
      }),
    })
  }
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>B. Tahfidz Assessment</CardTitle>
          <CardDescription>
            Memorization progress and single-sitting 1-Juz examination.
          </CardDescription>
        </CardHeader>
      </Card>
      <Card>
        <CardHeader className="border-b">
          <CardTitle>
            B.1. Daily Memorization &amp; Revision Breakdown
          </CardTitle>
          <CardDescription>
            Search and add only the surahs you want to assess. Templates use the
            average of Fluency and Tajwid; review each remark before saving.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 px-0">
          {canManage && (
            <Field className="px-6">
              <FieldLabel htmlFor="surah-search">
                Search Surah or Juz
              </FieldLabel>
              <Input
                id="surah-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="An-Naba', 78, or Juz 30"
              />
              {!surahs.length ? (
                <p className="text-xs text-muted-foreground">
                  Surah data unavailable. Reload to search again.
                </p>
              ) : (
                search.trim() &&
                (results.length ? (
                  <ul
                    aria-label="Search results"
                    className="max-h-56 overflow-y-auto border"
                  >
                    {results.map(({ juz, surah }) => {
                      const added = entries.some(
                        (row) =>
                          row.juz === juz && row.surahNumber === surah.nomor
                      )
                      return (
                        <li
                          key={`${juz}-${surah.nomor}`}
                          className="flex items-center justify-between gap-2 border-b px-3 py-2 last:border-0"
                        >
                          <span className="text-xs">
                            {surah.namaLatin} · Juz {juz}
                          </span>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={added}
                            aria-label={`Add ${surah.namaLatin}, Juz ${juz}`}
                            onClick={() => addSurah(juz, surah)}
                          >
                            {added ? "Added" : "Add"}
                          </Button>
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    No matching surahs.
                  </p>
                ))
              )}
            </Field>
          )}
          {juzWithEntries.map((juz) => (
            <section key={juz} aria-label={`Juz ${juz}`}>
              <h3 className="border-y px-6 py-2 text-sm font-medium">
                Juz {juz}
              </h3>
              <DataSheetGrid
                className="teacher-grid report-input-grid"
                value={entries
                  .filter((row) => row.juz === juz)
                  .sort((a, b) => a.surahNumber - b.surahNumber)
                  .map((row, index) => ({
                    ...row,
                    key: `${juz}-${row.surahNumber}`,
                    number: index + 1,
                  }))}
                onChange={(next) => updateDaily(juz, next)}
                columns={dailyColumns(canManage, setSurahToRemove)}
                rowKey="key"
                rowHeight={52}
                headerRowHeight={44}
                gutterColumn={false}
                lockRows
                disableContextMenu
              />
            </section>
          ))}
          {!juzWithEntries.length && (
            <p className="px-6 text-sm text-muted-foreground">
              No surahs added yet.
            </p>
          )}
          <AlertDialog
            open={surahToRemove !== null}
            onOpenChange={(open) => {
              if (!open) setSurahToRemove(null)
            }}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Remove surah?</AlertDialogTitle>
                <AlertDialogDescription>
                  Remove {surahToRemove?.surahName} from Juz{" "}
                  {surahToRemove?.juz}? This also removes its assessment. The
                  change is saved automatically.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancelButton>Cancel</AlertDialogCancelButton>
                <AlertDialogActionButton
                  onClick={() => {
                    if (!surahToRemove) return
                    onChange({
                      dailyMemorization: entries.filter(
                        (row) =>
                          row.juz !== surahToRemove.juz ||
                          row.surahNumber !== surahToRemove.surahNumber
                      ),
                    })
                  }}
                >
                  Remove
                </AlertDialogActionButton>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="border-b">
          <CardTitle>B.2. Single-Sitting 1-Juz Examination Record</CardTitle>
          <CardDescription>
            Select which Juz to show. Hiding a Juz does not delete its exam
            data. Completed scores generate a score summary, not a passing
            decision.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 px-0">
          {canManage && (
            <Field className="px-6">
              <FieldLabel htmlFor="exam-juz">Select Juz</FieldLabel>
              <DropdownMenu>
                <DropdownMenuTrigger
                  id="exam-juz"
                  render={
                    <Button
                      variant="outline"
                      className="w-full justify-between border-input bg-transparent font-normal"
                    />
                  }
                >
                  <span className="text-muted-foreground">
                    {selectedExamJuz.length
                      ? `${selectedExamJuz.length} selected`
                      : "Choose Juz to display"}
                  </span>
                  <ChevronDownIcon aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="start"
                  className="max-h-56 border shadow-none ring-0"
                >
                  {descendingJuz.map((juz) => (
                    <DropdownMenuCheckboxItem
                      key={juz}
                      className="border-b px-3 py-2 last:border-0"
                      checked={selectedExamJuz.includes(juz)}
                      closeOnClick={false}
                      onCheckedChange={(checked) =>
                        onChange({
                          visibleExamJuz: checked
                            ? [...selectedExamJuz, juz]
                            : selectedExamJuz.filter((value) => value !== juz),
                        })
                      }
                    >
                      Juz {juz}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </Field>
          )}
          {selectedExamJuz.length ? (
            <DataSheetGrid
              className="teacher-grid report-input-grid"
              value={toExamRows(
                exams.filter(
                  (exam) =>
                    exam.juz !== null && selectedExamJuz.includes(exam.juz)
                )
              )}
              onChange={updateExams}
              columns={examColumns(canManage)}
              rowKey="juz"
              rowHeight={52}
              headerRowHeight={44}
              gutterColumn={false}
              lockRows
              disableContextMenu
            />
          ) : (
            <p className="px-6 text-sm text-muted-foreground">
              No Juz selected.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

type DailyRow = {
  key: string
  number: number
  juz: number
  surahNumber: number
  surahName: string
  verseRange: string
  status: string
  fluency: number | null
  tajwid: number | null
  remarks: string
}
type ExamRow = TahsinSemesterPayload["exams"][number] & {
  number: number
  finalScore: number | null
  grade: string
}
const text = <T extends Record<string, unknown>>(
  key: keyof T,
  title: string,
  minWidth: number,
  disabled = false
): Column<T> => ({
  ...keyColumn<T, keyof T>(
    key,
    createTextColumn<string>({ continuousUpdates: true }) as Column<T[keyof T]>
  ),
  title,
  minWidth,
  disabled,
})
const score = <T extends Record<string, unknown>>(
  key: keyof T,
  title: string
): Column<T> => ({
  ...keyColumn<T, keyof T>(key, intColumn as Column<T[keyof T]>),
  title,
  minWidth: 100,
})
type AdabRow = TahsinSemesterPayload["adab"][string] & {
  key: string
  number: number
  aspect: string
}

function AdabGradeCell({
  rowData,
  setRowData,
  focus,
  stopEditing,
}: CellProps<AdabRow>) {
  if (!focus) return <span className="px-2">{rowData.grade || "—"}</span>

  return (
    <select
      autoFocus
      aria-label={`Grade: ${rowData.aspect}`}
      className="h-full w-full bg-background px-2 text-xs outline-none"
      value={rowData.grade}
      onChange={(event) => {
        setRowData({ ...rowData, grade: event.target.value })
        stopEditing({ nextRow: false })
      }}
      onBlur={() => stopEditing({ nextRow: false })}
    >
      <option value="">—</option>
      {adabGrades.map((grade) => (
        <option key={grade}>{grade}</option>
      ))}
    </select>
  )
}

function adabColumns(canManage: boolean): Column<AdabRow>[] {
  return [
    text<AdabRow>("number", "No", 56, true),
    text<AdabRow>("aspect", "Character & Habit Aspect", 350, true),
    {
      title: "Grade",
      minWidth: 90,
      component: AdabGradeCell,
      disabled: !canManage,
      disableKeys: true,
      keepFocus: true,
      copyValue: ({ rowData }) => rowData.grade,
      deleteValue: ({ rowData }) => ({ ...rowData, grade: "" }),
      pasteValue: ({ rowData, value }) => {
        const grade = value.trim().toUpperCase()
        return grade === "" || adabGrades.includes(grade)
          ? { ...rowData, grade }
          : rowData
      },
    },
    text<AdabRow>("remarks", "Halaqah Observation Remarks", 360, !canManage),
  ]
}

const dailyStatuses = ["Not Started", "In Progress", "Completed"]

function DailyStatusCell({
  rowData,
  setRowData,
  focus,
  stopEditing,
}: CellProps<DailyRow>) {
  if (!focus) return <span className="px-2">{rowData.status || "—"}</span>

  return (
    <select
      autoFocus
      aria-label={`Status: ${rowData.surahName}, Juz ${rowData.juz}`}
      className="h-full w-full bg-background px-2 text-xs outline-none"
      value={rowData.status}
      onChange={(event) => {
        setRowData({ ...rowData, status: event.target.value })
        stopEditing({ nextRow: false })
      }}
      onBlur={() => stopEditing({ nextRow: false })}
    >
      <option value="">—</option>
      {rowData.status && !dailyStatuses.includes(rowData.status) && (
        <option value={rowData.status} disabled>
          {rowData.status}
        </option>
      )}
      {dailyStatuses.map((status) => (
        <option key={status}>{status}</option>
      ))}
    </select>
  )
}

function dailyColumns(
  canManage: boolean,
  remove: (row: DailyRow) => void
): Column<DailyRow>[] {
  return [
    text<DailyRow>("number", "No.", 56, true),
    text<DailyRow>("surahName", "Surah Name", 180, true),
    text<DailyRow>("verseRange", "Verse Range", 130, !canManage),
    {
      title: "Status",
      minWidth: 140,
      component: DailyStatusCell,
      disabled: !canManage,
      disableKeys: true,
      keepFocus: true,
      copyValue: ({ rowData }) => rowData.status,
      deleteValue: ({ rowData }) => ({ ...rowData, status: "" }),
      pasteValue: ({ rowData, value }) => {
        const status = value.trim()
        return status === "" || dailyStatuses.includes(status)
          ? { ...rowData, status }
          : rowData
      },
    },
    { ...score<DailyRow>("fluency", "Fluency"), disabled: !canManage },
    { ...score<DailyRow>("tajwid", "Tajwid"), disabled: !canManage },
    text<DailyRow>("remarks", "Daily Recitation Remarks", 360, !canManage),
    ...(canManage
      ? [
          {
            title: "Actions",
            minWidth: 96,
            maxWidth: 96,
            disableKeys: true,
            keepFocus: true,
            component: ({ rowData }: { rowData: DailyRow }) => (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="text-destructive hover:text-destructive"
                aria-label={`Remove ${rowData.surahName} from Juz ${rowData.juz}`}
                onClick={() => remove(rowData)}
              >
                <Trash2Icon aria-hidden="true" />
              </Button>
            ),
          },
        ]
      : []),
  ]
}
function toExamRows(exams: TahsinSemesterPayload["exams"]): ExamRow[] {
  return exams.map((exam, index) => {
    const finalScore = assessmentAverage(exam)
    return {
      ...exam,
      number: index + 1,
      finalScore,
      grade: exam.status === "Pending" ? "Pending" : predicate(finalScore),
    }
  })
}
function examColumns(canManage: boolean): Column<ExamRow>[] {
  return [
    text<ExamRow>("number", "No.", 56, true),
    text<ExamRow>("juz", "Juz Tested", 100, true),
    {
      ...keyColumn<ExamRow, "examDate">("examDate", reportDateColumn),
      title: "Exam Date",
      disabled: !canManage,
    },
    { ...score<ExamRow>("fluency", "Fluency"), disabled: !canManage },
    { ...score<ExamRow>("tajwid", "Tajwid"), disabled: !canManage },
    text<ExamRow>("finalScore", "Final Score", 120, true),
    text<ExamRow>("grade", "Grade", 140, true),
    text<ExamRow>(
      "remarks",
      "Examination Remarks & Examiner Notes",
      400,
      !canManage
    ),
  ]
}

function toTahsinRows(payload: TahsinSemesterPayload): TahsinRow[] {
  return tahsinDomains.map(([key, domain], index) => {
    const value = payload.tahsin[key] ?? { score: null, description: "" }
    return {
      key,
      number: index + 1,
      domain,
      score: value.score,
      predicate: predicate(value.score),
      description: value.description,
    }
  })
}

function tahsinColumns(canManage: boolean): Column<TahsinRow>[] {
  return [
    {
      ...keyColumn<TahsinRow, "number">("number", intColumn as Column<number>),
      title: "No.",
      minWidth: 56,
      maxWidth: 56,
      disabled: true,
    },
    {
      ...keyColumn<TahsinRow, "domain">("domain", createTextColumn<string>()),
      title: "Assessment Domain",
      minWidth: 220,
      disabled: true,
    },
    {
      ...keyColumn<TahsinRow, "score">("score", intColumn),
      title: "Score",
      minWidth: 110,
      disabled: !canManage,
    },
    {
      ...keyColumn<TahsinRow, "predicate">(
        "predicate",
        createTextColumn<string>()
      ),
      title: "Predicate",
      minWidth: 150,
      disabled: true,
    },
    {
      ...keyColumn<TahsinRow, "description">(
        "description",
        createTextColumn<string>({ continuousUpdates: true })
      ),
      title: "Achievement Description",
      minWidth: 360,
      disabled: !canManage,
    },
  ]
}
