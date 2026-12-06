"use client"

import { useState } from "react"
import { CalendarIcon } from "lucide-react"
import type { Column } from "react-datasheet-grid"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { formatReportIssueDate, parseReportDate } from "@/lib/report-date"

export function ReportDatePicker({
  id,
  value,
  onChange,
  onClose,
}: {
  id?: string
  value: string
  onChange?: (value: string) => void
  onClose?: () => void
}) {
  const [open, setOpen] = useState(false)
  const utc = parseReportDate(value)
  const selected = utc ? new Date(`${value}T12:00:00`) : undefined
  const label = formatReportIssueDate(value)
  if (!onChange)
    return (
      <span id={id} className="px-2">
        {label || value || "—"}
      </span>
    )

  function select(value: string) {
    onChange?.(value)
    setOpen(false)
    onClose?.()
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) onClose?.()
      }}
    >
      <PopoverTrigger
        render={
          <Button
            type="button"
            id={id}
            variant="outline"
            className="w-full justify-between font-normal"
          />
        }
      >
        {label || value || "Select date"}
        <CalendarIcon />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-auto p-0"
        onKeyDown={(event) => {
          if (event.key !== "Escape") event.stopPropagation()
        }}
      >
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected}
          onSelect={(date) => {
            if (!date) return select("")
            select(
              `${String(date.getFullYear()).padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
            )
          }}
        />
        {value && (
          <Button
            type="button"
            variant="ghost"
            className="w-full"
            onClick={() => select("")}
          >
            Clear date
          </Button>
        )}
      </PopoverContent>
    </Popover>
  )
}

export const reportDateColumn: Column<string> = {
  component: ({ rowData, setRowData, stopEditing, disabled }) => (
    <ReportDatePicker
      value={rowData}
      onChange={disabled ? undefined : setRowData}
      onClose={() => stopEditing({ nextRow: false })}
    />
  ),
  minWidth: 170,
  keepFocus: true,
  disableKeys: true,
  copyValue: ({ rowData }) => rowData,
  deleteValue: () => "",
  pasteValue: ({ rowData, value }) =>
    value === "" || parseReportDate(value) ? value : rowData,
}
