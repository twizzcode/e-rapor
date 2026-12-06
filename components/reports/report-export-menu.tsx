"use client"

import * as React from "react"
import type { jsPDF as JsPdf } from "jspdf"
import {
  ChevronDownIcon,
  DownloadIcon,
  FileArchiveIcon,
  FileTextIcon,
  Loader2Icon,
  PrinterIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { reportPageRanges } from "@/lib/report-pagination"
import {
  DropdownMenuCheckboxItem,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const A4_WIDTH_MM = 210
const A4_HEIGHT_MM = 297
const stampSelector = "img.report-stamp, img[data-report-stamp]"

type ExportMode = "all" | "per-student" | "print"

export function ReportExportMenu({
  pageSelector,
  periodLabel,
  grade,
  disabled = false,
  showStampOption = true,
}: {
  pageSelector: string
  periodLabel: string
  grade?: number
  disabled?: boolean
  showStampOption?: boolean
}) {
  const [pending, setPending] = React.useState<ExportMode | null>(null)
  const [includeSignatures, setIncludeSignatures] = React.useState(true)
  const [includeStamp, setIncludeStamp] = React.useState(true)
  const refreshPreview = React.useRef<(() => void) | null>(null)
  const isBusy = pending !== null

  React.useEffect(() => {
    const pages = getPages(pageSelector)
    pages.forEach((page) => {
      page.dataset.includeSignatures = String(includeSignatures)
      page.dataset.includeStamp = String(includeStamp)
    })
    const preview = mountReportPreview(pages)
    refreshPreview.current = preview.render
    return () => {
      refreshPreview.current = null
      preview.unmount()
    }
  }, [includeSignatures, includeStamp, pageSelector])

  async function printReports() {
    setPending("print")
    try {
      const reports = getPages(pageSelector)
      await waitForReportImages(reports)
      refreshPreview.current?.()
      await waitForReportImages(
        reports.flatMap((report) => {
          const preview = report.nextElementSibling
          return preview instanceof HTMLElement &&
            preview.matches(".report-paginated-preview")
            ? [preview]
            : []
        })
      )
      window.print()
    } finally {
      setPending(null)
    }
  }

  async function exportAll() {
    const pages = getPages(pageSelector)
    if (!pages.length) {
      toast.error("No report pages to export.")
      return
    }

    setPending("all")
    const toastId = toast.loading(
      `Preparing ${pages.length} report${pages.length === 1 ? "" : "s"}…`
    )

    try {
      const pdf = await renderPdf(pages)
      pdf.save(`${fileNameBase(periodLabel, grade)}.pdf`)
      toast.success("PDF exported.", { id: toastId })
    } catch (error) {
      console.error(error)
      toast.error("Failed to export PDF.", { id: toastId })
    } finally {
      setPending(null)
    }
  }

  async function exportPerStudent() {
    const pages = getPages(pageSelector)
    if (!pages.length) {
      toast.error("No report pages to export.")
      return
    }

    setPending("per-student")
    const toastId = toast.loading(
      `Preparing ${pages.length} student PDF${pages.length === 1 ? "" : "s"}…`
    )

    try {
      const { default: JSZip } = await import("jszip")
      const zip = new JSZip()

      for (const [index, page] of pages.entries()) {
        toast.loading(`Exporting ${index + 1} of ${pages.length}…`, {
          id: toastId,
        })

        const pdf = await renderPdf([page])

        const studentName =
          page.dataset.studentName?.trim() || `Student ${index + 1}`
        const fileName = `${fileNameBase(
          `${index + 1}. ${studentName} - ${periodLabel}`,
          grade
        )}.pdf`
        zip.file(fileName, pdf.output("blob"))
      }

      const archive = await zip.generateAsync({ type: "blob" })
      downloadBlob(
        archive,
        `${fileNameBase(`${periodLabel} - Per Student`, grade)}.zip`
      )
      toast.success("Student PDFs exported.", { id: toastId })
    } catch (error) {
      console.error(error)
      toast.error("Failed to export student PDFs.", { id: toastId })
    } finally {
      setPending(null)
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={disabled || isBusy}
        render={<Button variant="default" />}
      >
        {isBusy ? <Loader2Icon className="animate-spin" /> : <DownloadIcon />}
        Print / Export
        <ChevronDownIcon className="ml-1" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuCheckboxItem
          checked={includeSignatures}
          onCheckedChange={setIncludeSignatures}
        >
          Include signatures
        </DropdownMenuCheckboxItem>
        {showStampOption && (
          <DropdownMenuCheckboxItem
            checked={includeStamp}
            onCheckedChange={setIncludeStamp}
          >
            Include school stamp
          </DropdownMenuCheckboxItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={isBusy} onClick={printReports}>
          <PrinterIcon />
          Print
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={isBusy} onClick={exportAll}>
          <FileTextIcon />
          Export PDF (all students)
        </DropdownMenuItem>
        <DropdownMenuItem disabled={isBusy} onClick={exportPerStudent}>
          <FileArchiveIcon />
          Export PDF per student (.zip)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

async function renderPdf(pages: HTMLElement[]) {
  const { jsPDF } = await import("jspdf")
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  })

  for (const [index, page] of pages.entries()) {
    if (index > 0) pdf.addPage()

    await addReportPages(pdf, page)
  }

  return pdf
}

function measureReport(report: HTMLElement) {
  const bounds = report.getBoundingClientRect()
  const style = getComputedStyle(report)
  const mmPerPixel = A4_WIDTH_MM / bounds.width
  const top = Math.floor(parseFloat(style.paddingTop))
  const bottomPadding = Math.floor(parseFloat(style.paddingBottom))
  const pageHeight = Math.floor(A4_HEIGHT_MM / mmPerPixel) - top - bottomPadding
  const artwork = Array.from(
    report.querySelectorAll(`${stampSelector}, .report-signature-image img`),
    (element) => ({
      footer: element.closest("footer"),
      bounds: element.getBoundingClientRect(),
    })
  )
  const bottom = Math.max(
    top + 1,
    ...Array.from(report.children, (element) =>
      Math.ceil(element.getBoundingClientRect().bottom - bounds.top)
    ),
    ...artwork.map(({ bounds: image }) => Math.ceil(image.bottom - bounds.top))
  )
  const blocks = Array.from(
    report.querySelectorAll("header, footer, h1, h2, h3, h4, thead, tr, dl, p"),
    (element) => {
      const rect = element.getBoundingClientRect()
      const next = element.matches("h1, h2, h3, h4, thead")
        ? element.nextElementSibling
        : null
      const firstRow = next?.querySelector("tbody tr, tr")
      const following = firstRow ?? next?.firstElementChild ?? next
      const images = artwork.filter(({ footer }) => footer === element)
      const top = Math.min(rect.top, ...images.map(({ bounds }) => bounds.top))
      const bottom = Math.max(
        following?.getBoundingClientRect().bottom ?? rect.bottom,
        ...images.map(({ bounds }) => bounds.bottom)
      )
      return {
        top: Math.floor(top - bounds.top),
        bottom: Math.ceil(bottom - bounds.top),
      }
    }
  )

  // ponytail: preserve measured blocks when they fit; split oversized content across sheets.
  return {
    bounds,
    mmPerPixel,
    top,
    ranges: reportPageRanges(top, bottom, pageHeight, blocks),
  }
}

async function waitForReportImages(reports: HTMLElement[]) {
  await Promise.all([
    document.fonts.ready,
    ...reports.flatMap((report) =>
      Array.from(report.querySelectorAll("img"), (image) => {
        image.loading = "eager"
        return image.decode().catch(() => undefined)
      })
    ),
  ])
}

async function addReportPages(pdf: JsPdf, report: HTMLElement) {
  const { default: html2canvas } = await import("html2canvas-pro")
  await waitForReportImages([report])
  const { bounds, mmPerPixel, top, ranges } = measureReport(report)
  const stamps =
    report.dataset.includeStamp === "false"
      ? []
      : Array.from(
          report.querySelectorAll<HTMLImageElement>(stampSelector),
          (image) => ({
            image,
            rect: image.getBoundingClientRect(),
            opacity: Number(getComputedStyle(image).opacity),
          })
        )
  if (stamps.some(({ image }) => !image.naturalWidth)) {
    throw new Error("Could not load the school stamp.")
  }

  for (const [index, range] of ranges.entries()) {
    const height = range.bottom - range.top
    const canvas = await html2canvas(report, {
      x: 0,
      y: range.top,
      width: Math.ceil(bounds.width),
      height,
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
      ignoreElements: (element) => element.matches(stampSelector),
    })
    if (index > 0) pdf.addPage()
    try {
      // Draw stamps separately so the PDF does not depend on CSS capture of the overlay.
      const context = canvas.getContext("2d")!
      context.resetTransform()
      const scale = canvas.width / Math.ceil(bounds.width)
      for (const { image, rect, opacity } of stamps) {
        const y = rect.top - bounds.top - range.top
        if (y >= height || y + rect.height <= 0) continue
        const ratio = Math.min(
          rect.width / image.naturalWidth,
          rect.height / image.naturalHeight
        )
        const width = image.naturalWidth * ratio
        const imageHeight = image.naturalHeight * ratio
        context.globalAlpha = opacity
        context.drawImage(
          image,
          (rect.left - bounds.left + (rect.width - width) / 2) * scale,
          (y + (rect.height - imageHeight) / 2) * scale,
          width * scale,
          imageHeight * scale
        )
      }
      context.globalAlpha = 1
      pdf.addImage(
        canvas,
        "PNG",
        0,
        top * mmPerPixel,
        A4_WIDTH_MM,
        height * mmPerPixel,
        `report-sheet-${pdf.getNumberOfPages()}`
      )
    } finally {
      canvas.width = 0
      canvas.height = 0
    }
  }
}

function mountReportPreview(reports: HTMLElement[]) {
  const previews = reports.map((report) => {
    const preview = document.createElement("div")
    preview.className = "report-paginated-preview"
    preview.setAttribute("aria-hidden", "true")
    preview.inert = true
    report.after(preview)
    return { report, preview }
  })
  let frame = 0
  function render() {
    cancelAnimationFrame(frame)
    for (const { report, preview } of previews) {
      const { top, ranges } = measureReport(report)
      preview.replaceChildren()
      report.classList.add("report-preview-source")
      for (const range of ranges) {
        const sheet = document.createElement("div")
        sheet.className = "report-preview-sheet"
        const crop = document.createElement("div")
        crop.className = "report-preview-crop"
        crop.style.top = `${top}px`
        crop.style.height = `${range.bottom - range.top}px`
        const copy = report.cloneNode(true) as HTMLElement
        copy.classList.remove("report-preview-source")
        copy.querySelectorAll("img").forEach((image) => {
          image.loading = "eager"
        })
        copy.style.boxShadow = "none"
        copy.style.marginTop = `${-range.top}px`
        crop.append(copy)
        sheet.append(crop)
        preview.append(sheet)
      }
    }
  }
  function refresh() {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(render)
  }
  const resize = new ResizeObserver(refresh)
  const layout = new MutationObserver(refresh)
  for (const { report } of previews) {
    resize.observe(report)
    const container = report.closest(".monthly-report-export")
    if (container)
      layout.observe(container, {
        attributes: true,
        attributeFilter: ["style"],
      })
  }
  refresh()
  return {
    render,
    unmount() {
      cancelAnimationFrame(frame)
      resize.disconnect()
      layout.disconnect()
      for (const { report, preview } of previews) {
        report.classList.remove("report-preview-source")
        preview.remove()
      }
    },
  }
}

function getPages(pageSelector: string) {
  return Array.from(
    document.querySelectorAll<HTMLElement>(pageSelector)
  ).filter((page) => !page.closest(".report-paginated-preview"))
}

function fileNameBase(label: string, grade?: number) {
  return safeFileName(grade === undefined ? label : `${label} - Grade ${grade}`)
}

function safeFileName(value: string) {
  return (
    value
      .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-")
      .replace(/\s+/g, " ")
      .replace(/[. ]+$/g, "")
      .trim() || "report"
  )
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = fileName
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}
