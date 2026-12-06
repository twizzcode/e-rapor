"use client"

import * as React from "react"

const leaveEvent = "report-autosave-leave"

export function canLeaveReport() {
  return window.dispatchEvent(new Event(leaveEvent, { cancelable: true }))
}

export function changedReportRows<T>(draft: T[], saved: T[]) {
  return draft.filter(
    (row, index) => JSON.stringify(row) !== JSON.stringify(saved[index])
  )
}

export function useReportAutosave<T>(
  draft: T,
  enabled: boolean,
  save: (draft: T, saved: T) => Promise<{ error?: string }>,
  initialSaved = draft
) {
  const [saved, setSaved] = React.useState(initialSaved)
  const [saving, setSaving] = React.useState(false)
  const inFlight = React.useRef(false)
  const [failure, setFailure] = React.useState<{
    snapshot: string
    message: string
  }>()
  const snapshot = JSON.stringify(draft)
  const dirty = enabled && snapshot !== JSON.stringify(saved)
  const error =
    dirty && failure?.snapshot === snapshot ? failure.message : undefined
  const persist = React.useEffectEvent(async (expected: string) => {
    if (!dirty || inFlight.current || expected !== snapshot) return
    inFlight.current = true
    const submitted = draft
    setSaving(true)
    setFailure(undefined)
    try {
      const result = await save(submitted, saved)
      if (result.error) setFailure({ snapshot, message: result.error })
      else setSaved(submitted)
    } catch {
      setFailure({ snapshot, message: "Could not save changes." })
    } finally {
      inFlight.current = false
      setSaving(false)
    }
  })

  React.useEffect(() => {
    if (!dirty || saving || error) return
    const timer = window.setTimeout(() => persist(snapshot), 1000)
    return () => window.clearTimeout(timer)
  }, [dirty, saving, error, snapshot])

  React.useEffect(() => {
    const retry = () => setFailure(undefined)
    window.addEventListener("online", retry)
    return () => window.removeEventListener("online", retry)
  }, [])

  React.useEffect(() => {
    if (!dirty && !saving) return
    const unload = (event: BeforeUnloadEvent) => event.preventDefault()
    const guard = (event: Event) => {
      if (
        !window.confirm(
          "Some changes are not saved yet. Leave without waiting for autosave?"
        )
      ) {
        event.preventDefault()
        event.stopImmediatePropagation()
      }
    }
    const click = (event: MouseEvent) => {
      if (
        event.button ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return
      const link = (event.target as Element | null)?.closest<HTMLAnchorElement>(
        "a[href]"
      )
      if (
        link?.origin === location.origin &&
        link.href !== location.href &&
        !link.target &&
        !link.download &&
        !canLeaveReport()
      ) {
        event.preventDefault()
        event.stopPropagation()
      }
    }
    window.addEventListener("beforeunload", unload)
    window.addEventListener(leaveEvent, guard)
    document.addEventListener("click", click, true)
    return () => {
      window.removeEventListener("beforeunload", unload)
      window.removeEventListener(leaveEvent, guard)
      document.removeEventListener("click", click, true)
    }
  }, [dirty, saving])

  return { dirty, saving, error }
}

export function ReportAutosaveStatus({
  dirty,
  saving,
  error,
}: ReturnType<typeof useReportAutosave>) {
  return (
    <span
      role="status"
      className="inline-flex min-h-8 items-center border px-3 text-xs text-muted-foreground"
    >
      {saving
        ? "Saving…"
        : error
          ? `Not saved: ${error} Edit to retry.`
          : dirty
            ? "Unsaved changes…"
            : "Up to date"}
    </span>
  )
}
