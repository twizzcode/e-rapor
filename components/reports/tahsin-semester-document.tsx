import type { ComponentProps, ReactNode } from "react"

import { ReportIdentity } from "@/components/reports/report-identity"
import { SemesterReportHeader } from "@/components/reports/semester-report-document"

import type { TahsinSemesterPayload } from "@/db/schema"
import { formatReportIssueDate } from "@/lib/report-date"
import {
  adabAspects,
  blankSemesterPayload,
  predicate,
  tahsinDomains,
  visibleExamJuz,
} from "@/lib/tahsin-semester"

type Signer = { name?: string | null; signature: string | null }

export function TahsinSemesterDocument({
  students,
  period,
  academicYear,
  school,
  mentor,
  stamp,
}: {
  students: {
    id: string
    name: string
    nisn: string | null
    payload: TahsinSemesterPayload | null
  }[]
  period: string
  academicYear: string
  school: ComponentProps<typeof SemesterReportHeader>["school"]
  mentor: Signer
  stamp?: string | null
}) {
  return (
    <div className="monthly-report-document">
      {(students.length
        ? students
        : [{ id: "blank", name: "", nisn: "", payload: null }]
      ).map((student) => {
        const payload = student.payload ?? blankSemesterPayload()
        const visibleJuz = visibleExamJuz(payload)
        const daily = [...payload.dailyMemorization].sort(
          (a, b) => b.juz - a.juz || a.surahNumber - b.surahNumber
        )
        const exams = [...visibleJuz]
          .sort((a, b) => b - a)
          .map((juz) => ({
            juz,
            entry: payload.exams.find((row) => row.juz === juz),
          }))
        return (
          <article
            key={student.id}
            className="monthly-report-page tahsin-semester-print-page"
            data-report-page
            data-student-name={student.name || "Blank Template"}
          >
            <SemesterReportHeader school={school} />
            <h2>Tahsin &amp; Tahfidz Report - Academic Year {academicYear}</h2>
            <ReportIdentity
              name={student.name}
              nisn={student.nisn}
              period={period}
              details={[
                ["Qur'an Mentor", mentor.name],
                ["Current Stage", payload.currentStage],
              ]}
            />
            <h3>A. Tahsin Assessment</h3>
            <ReportTable
              headers={[
                "No",
                "Tahsin Assessment Area",
                "Score",
                "Grade",
                "Achievement Description",
              ]}
              rows={tahsinDomains.map(([key, label], index) => {
                const entry = payload.tahsin?.[key]
                const score = entry?.score ?? null
                return [
                  index + 1,
                  label,
                  score,
                  score === null ? null : predicate(score),
                  entry?.description,
                ]
              })}
            />
            <h3>B. Tahfidz Assessment</h3>
            <h4>B.1. Daily Memorization &amp; Revision Breakdown</h4>
            <ReportTable
              headers={[
                "No",
                "Surah Name",
                "Verse Range",
                "Status",
                "Fluency",
                "Tajwid",
                "Daily Recitation Remarks",
              ]}
              rows={daily.map((row, index) => [
                index + 1,
                `${row.surahName} (Juz ${row.juz})`,
                row.verseRange,
                row.status,
                row.fluency,
                row.tajwid,
                row.remarks,
              ])}
            />
            <h4>B.2. Single-Sitting 1-Juz Examination Record</h4>
            <ReportTable
              headers={[
                "No",
                "Juz Tested",
                "Exam Date",
                "Fluency",
                "Tajwid",
                "Final Score",
                "Grade",
                "Examination Remarks & Examiner Notes",
              ]}
              rows={exams.map(({ juz, entry }, index) => {
                const score =
                  entry?.fluency == null || entry.tajwid == null
                    ? null
                    : (entry.fluency + entry.tajwid) / 2
                return [
                  index + 1,
                  `Juz ${juz}`,
                  formatReportIssueDate(entry?.examDate) || entry?.examDate,
                  entry?.fluency,
                  entry?.tajwid,
                  score,
                  entry?.status === "Pending"
                    ? "Pending"
                    : score === null
                      ? null
                      : predicate(score),
                  entry?.remarks,
                ]
              })}
            />
            <h3>
              C. Attitude, Discipline &amp; Etiquette (Adab) Toward the
              Qur&apos;an
            </h3>
            <ReportTable
              headers={[
                "No",
                "Character & Habit Aspect",
                "Grade",
                "Halaqah Observation Remarks",
              ]}
              rows={adabAspects.map(([key, label], index) => [
                index + 1,
                label,
                payload.adab?.[key]?.grade,
                payload.adab?.[key]?.remarks,
              ])}
            />
            <h3>
              D. Mentor&apos;s Remarks &amp; Home-School Partnership
              Recommendations
            </h3>
            <h4>Progress Notes &amp; Commendation</h4>
            <p className="report-comment">{payload.mentorNotes}</p>
            <h4>Home Support &amp; Parental Guidance Recommendation</h4>
            <p className="report-comment">{payload.homeSupport}</p>
            <h3>
              E. Grading Scale, Passing Standards &amp; Official Authorization
            </h3>
            <ReportTable
              gradingScale
              headers={[
                "Score Range",
                "Grade / Predicate",
                "Tahsin & Daily Submission Criteria",
                "Single-Sitting 1-Juz Exam Passing Criteria",
              ]}
              rows={[
                [
                  "90–100",
                  "Mumtaz (Distinction)",
                  "Highly fluent, accurate tajwid & makhraj, unassisted.",
                  "PASSED — Maximum of 2 minor prompts (tawaqquf / tajwid).",
                ],
                [
                  "80–89",
                  "Jayyid Jiddan (Very Good)",
                  "Fluent with at most 1–2 minor corrections.",
                  "PASSED — Maximum of 3–5 examiner prompts / corrections.",
                ],
                [
                  "75–79",
                  "Jayyid (Good)",
                  "Moderately fluent; meets minimum passing standard.",
                  "CONDITIONAL PASS — 6–8 corrections; mandatory revision.",
                ],
                [
                  "< 75",
                  "Maqbul (Needs Guidance)",
                  "Below minimum standard; requires remedial support.",
                  "NOT PASSED — Over 8 corrections; scheduled for re-exam (i'adah).",
                ],
              ]}
            />
            <footer className="tahsin-semester-footer mt-2 break-inside-avoid">
              <div className="report-signatures">
                <Signature title="Parent / Legal Guardian" />
                <Signature
                  title="Qur’an Teacher"
                  signer={mentor}
                  stamp={stamp}
                />
              </div>
            </footer>
          </article>
        )
      })}
    </div>
  )
}

function ReportTable({
  headers,
  rows,
  gradingScale = false,
}: {
  headers: string[]
  rows: ReactNode[][]
  gradingScale?: boolean
}) {
  return (
    <div
      className={
        gradingScale
          ? "report-section tahsin-semester-table tahsin-grading-scale"
          : "report-section tahsin-semester-table"
      }
    >
      <table>
        <thead>
          <tr>
            {headers.map((header) => (
              <th key={header} scope="col">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(rows.length ? rows : [headers.map(() => null)]).map(
            (row, index) => (
              <tr key={index}>
                {row.map((value, column) => (
                  <td key={column}>{value ?? "\u00a0"}</td>
                ))}
              </tr>
            )
          )}
        </tbody>
      </table>
    </div>
  )
}

function Signature({
  title,
  signer,
  stamp,
}: {
  title: string
  signer?: Signer
  stamp?: string | null
}) {
  return (
    <div className="report-homeroom-signature relative">
      <p>{title}</p>
      <div className="report-signature-image">
        {/* eslint-disable @next/next/no-img-element -- Embedded data URLs for report capture. */}
        {signer?.signature && (
          <img
            data-report-signature
            src={signer.signature}
            alt={`${title} signature`}
          />
        )}
      </div>
      {stamp && <img className="report-stamp" src={stamp} alt="School stamp" />}
      {/* eslint-enable @next/next/no-img-element */}
      <p>{signer?.name || "________________________"}</p>
    </div>
  )
}
