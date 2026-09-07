"use client"

import { useEffect, useRef, useState } from "react"
import { Calendar } from "lucide-react"

/**
 * Date display helpers for DD/MM/YYYY text inputs.
 *
 * Browsers render native <input type="date"> in the OS/browser locale
 * (e.g. MM/DD/YYYY on US-English Chrome) and provide no way to force a
 * different display order. These helpers back a plain text input that
 * *displays* DD/MM/YYYY while keeping the canonical ISO "YYYY-MM-DD" value
 * that forms, validation and the API already expect.
 */

/** "DD/MM/YYYY" → "YYYY-MM-DD", or "" if the text is not a real calendar date. */
export function parseDateDDMMYYYY(text: string): string {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim())
  if (!match) return ""
  const day = Number(match[1])
  const month = Number(match[2])
  const year = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return ""
  const probe = new Date(Date.UTC(year, month - 1, day))
  if (probe.getUTCFullYear() !== year || probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) {
    return ""
  }
  return `${match[3]}-${match[2]}-${match[1]}`
}

/** "YYYY-MM-DD" → "DD/MM/YYYY"; returns "" for empty or malformed input. */
export function formatDateDDMMYYYY(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return ""
  return `${match[3]}/${match[2]}/${match[1]}`
}

/** Insert slashes as the user types: "0709202" → "07/09/202". */
function applyDateMask(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 8)
  const parts = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)].filter(Boolean)
  return parts.join("/")
}

export const DATE_INPUT_HINT = "Format: DD/MM/YYYY"

interface DateInputProps {
  /** Canonical ISO value "YYYY-MM-DD" ("" allowed). */
  value: string
  onValueChange: (iso: string) => void
  className?: string
}

/**
 * Text input displaying DD/MM/YYYY but reporting an ISO value. While the
 * typed text is incomplete or invalid the reported value stays "" — callers
 * only ever see a valid ISO date or the empty string.
 */
export function DateInput({ value, onValueChange, className }: DateInputProps) {
  const [text, setText] = useState(() => formatDateDDMMYYYY(value))
  // Guards the sync effect: a change we emitted ourselves (partial/invalid
  // typing reports "") must not wipe the text the user is still typing.
  const lastEmitted = useRef(value)
  const invalid = text.length === 10 && parseDateDDMMYYYY(text) === ""

  useEffect(() => {
    if (value === lastEmitted.current) return
    lastEmitted.current = value
    setText(formatDateDDMMYYYY(value))
  }, [value])

  return (
    <div className="relative">
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="DD/MM/YYYY"
        value={text}
        onChange={(e) => {
          const masked = applyDateMask(e.target.value)
          const iso = parseDateDDMMYYYY(masked)
          lastEmitted.current = iso
          setText(masked)
          onValueChange(iso)
        }}
        className={`${className ?? ""} ${invalid ? "border-red-400 focus:ring-red-400 focus:border-red-400" : ""}`}
        aria-invalid={invalid || undefined}
      />
      {invalid && (
        <p className="text-xs text-red-500 mt-1">{DATE_INPUT_HINT}</p>
      )}
    </div>
  )
}

/**
 * Same input plus a calendar-icon button that opens the native date picker
 * (via showPicker on a rendered-but-invisible date input). On older browsers
 * without showPicker the click falls back to focusing the hidden input,
 * which still opens its picker.
 */
export function DateInputWithPicker(props: DateInputProps) {
  const hiddenRef = useRef<HTMLInputElement>(null)

  const openPicker = () => {
    const input = hiddenRef.current
    if (!input) return
    if (typeof input.showPicker === "function") {
      try {
        input.showPicker()
        return
      } catch {
        // Some browsers throw without transient user activation — fall through.
      }
    }
    input.focus()
    input.click()
  }

  return (
    <div className="relative">
      <DateInput {...props} />
      {/* Rendered (not display:none) so showPicker() is allowed to open it. */}
      <input
        ref={hiddenRef}
        type="date"
        value={props.value}
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => props.onValueChange(e.target.value)}
        className="absolute bottom-0 right-0 h-px w-px opacity-0 pointer-events-none"
      />
      <button
          type="button"
          aria-label="Buka kalender"
          onClick={openPicker}
          className="absolute right-2 top-2.5 p-1 text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
        >
          <Calendar size={16} />
        </button>
    </div>
  )
}

interface DateFilterFieldProps {
  /** Name of the hidden input submitted with the GET form. */
  name: string
  /** Initial ISO value ("YYYY-MM-DD" or ""). */
  defaultValue: string
}

/**
 * Date field for the server-rendered GET filter form: a visible DD/MM/YYYY
 * input plus a hidden input carrying the ISO value. While the text is
 * invalid the hidden input keeps the last valid date so an accidental
 * submit never sends a broken value.
 */
export function DateFilterField({ name, defaultValue }: DateFilterFieldProps) {
  const [iso, setIso] = useState(defaultValue)

  return (
    <>
      <input type="hidden" name={name} value={iso} />
      <DateInputWithPicker
        value={iso}
        onValueChange={setIso}
        className="px-3 py-1.5 pr-8 border border-[var(--border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]"
      />
    </>
  )
}
