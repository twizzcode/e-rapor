import assert from "node:assert/strict"
import { renderToStaticMarkup } from "react-dom/server"

import { ReportIdentity } from "../components/reports/report-identity"
import { MonthlyReportDocument } from "../components/reports/monthly-report-document"
import { SemesterReportDocument } from "../components/reports/semester-report-document"
import { TahsinSemesterDocument } from "../components/reports/tahsin-semester-document"
import { TahsinTahfidzReportDocument } from "../components/reports/tahsin-tahfidz-report-document"
import { blankSemesterPayload } from "../lib/tahsin-semester"
import { formatReportIssueDate } from "../lib/report-date"

assert.match(
  renderToStaticMarkup(
    <ReportIdentity name="Student" nisn={null} period="December 2026" />
  ),
  /<dt>Student ID<\/dt><dd>: <\/dd>/
)
assert.equal(formatReportIssueDate("2026-02-30"), "")
assert.equal(formatReportIssueDate("2024-02-29"), "29 Feb 2024")

const payload = blankSemesterPayload()
payload.issueDate = "2026-12-06"
payload.exams = [
  {
    juz: 30,
    examDate: "2026-11-30",
    fluency: null,
    tajwid: null,
    corrections: null,
    status: "",
    remarks: "",
  },
]
payload.visibleExamJuz = [30]
payload.tahsin.makharijul_huruf.score = 0

const settings = {
  period: "First Semester 2026/2027",
  academicYear: "2026/2027",
  school: {
    name: "Example School",
    address: "Example Address",
    logoUrl: null,
    foundationLogoUrl: null,
  },
  mentor: { name: "Example Teacher", signature: "data:image/png;base64,AA==" },
}
const empty = renderToStaticMarkup(
  <TahsinSemesterDocument {...settings} students={[]} />
)
assert.match(empty, /data-student-name="Blank Template"/)
assert.match(empty, /<header class="report-header">/)
assert.match(empty, /<h1>Example School<\/h1><p>Example Address<\/p>/)
assert.match(empty, /<dl class="report-identity">/)
assert.match(empty, /report-section tahsin-semester-table/)
assert.match(
  empty,
  /E\. Grading Scale, Passing Standards &amp; Official Authorization[\s\S]*tahsin-grading-scale[\s\S]*Mumtaz \(Distinction\)[\s\S]*Jayyid Jiddan \(Very Good\)[\s\S]*Jayyid \(Good\)[\s\S]*Maqbul \(Needs Guidance\)[\s\S]*<footer/
)
assert.match(empty, /Single-Sitting 1-Juz Exam Passing Criteria/)
assert.match(empty, /CONDITIONAL PASS — 6–8 corrections/)
assert.match(empty, /Halaqah Observation Remarks/)
assert.doesNotMatch(empty, /<td>Maqbul<\/td>|Juz 30/)

const report = renderToStaticMarkup(
  <TahsinSemesterDocument
    {...settings}
    stamp="data:image/png;base64,AA=="
    students={[
      {
        id: "1",
        name: "Student One",
        nisn: "1.250001",
        payload: null,
      },
      { id: "2", name: "Student Two", nisn: "124", payload },
    ]}
  />
)
assert.equal((report.match(/data-report-page/g) ?? []).length, 2)
assert.match(report, /<dt>Name<\/dt><dd>: Student One<\/dd>/)
assert.match(report, /<dt>Student ID<\/dt><dd>: 1\.250001<\/dd>/)
assert.match(report, /<dt>Period<\/dt><dd>: First Semester 2026\/2027<\/dd>/)
assert.doesNotMatch(report, /<dt>(Class|Halaqah Group)<\/dt>/)
assert.match(report, /<td>0<\/td><td>Maqbul<\/td>/)
assert.match(report, /Juz 30/)
assert.match(report, /30 Nov 2026/)
assert.doesNotMatch(report, /6 Desember 2026|6 Dec 2026/)
assert.match(report, /<img class="report-stamp"[^>]*alt="School stamp"/)
assert.doesNotMatch(report, /School Principal|Head of Qur/)
const footer = empty.match(/<footer[^>]*>[\s\S]*?<\/footer>/)?.[0] ?? ""
assert.match(
  footer,
  /<p>Parent \/ Legal Guardian<\/p>[\s\S]*<p>Qur’an Teacher<\/p>/
)
assert.match(
  footer,
  /data-report-signature="true"[^>]*alt="Qur’an Teacher signature"/
)
assert.doesNotMatch(footer, /School Principal|Head of Qur|data-report-stamp/)

const tahsinMonthly = renderToStaticMarkup(
  <TahsinTahfidzReportDocument
    classGroup={{ name: "Example Group" }}
    stampUrl="data:image/png;base64,AA=="
    grade={1}
    teacher={{ name: "Example Teacher", nip: null, signatureUrl: null }}
    semester={1}
    month={12}
    year={2026}
    students={[
      {
        id: "1",
        name: "Student One",
        nisn: "1.250001",
        levelCategory: "",
        weeks: [],
        targetAchievement: "",
        overallPerformance: "",
        teacherNotes: "",
        recommendation: "",
        ...{ reportDate: payload.issueDate },
      },
    ]}
  />
)
assert.match(
  tahsinMonthly,
  /<footer[^>]*>[\s\S]*Teacher Signature:[\s\S]*alt="School stamp"[^>]*class="report-stamp"[\s\S]*<\/footer>/
)
assert.match(tahsinMonthly, /<span>Student ID<\/span><span>:<\/span><strong>1\.250001<\/strong>/)
assert.doesNotMatch(tahsinMonthly, /6 Desember 2026|6 Dec 2026/)

const academic = {
  school: { ...settings.school, stampUrl: null },
  grade: 1,
  subjects: [],
  aspects: [],
  homeroomTeacher: null,
  principal: null,
}
const student = {
  id: "1",
  name: "Student One",
  nisn: "1.250001",
  personalSocialLevels: {},
  generalComment: "",
  reportDate: payload.issueDate,
}
for (const document of [
  <MonthlyReportDocument
    key="monthly"
    {...academic}
    period="December 2026"
    students={[{ ...student, subjectLevels: {} }]}
  />,
  <SemesterReportDocument
    key="semester"
    {...academic}
    academicYear="2026/2027"
    semester={1}
    students={[{ ...student, subjectScores: {} }]}
  />,
]) {
  const markup = renderToStaticMarkup(document)
  assert.match(markup, /<dt>Student ID<\/dt><dd>: 1\.250001<\/dd>/)
  assert.match(markup, /<footer class="report-signatures">/)
  assert.doesNotMatch(markup, /6 Desember 2026|6 Dec 2026/)
}
