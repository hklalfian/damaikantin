"use client"

import { Controller, type Control, type FieldValues, type Path } from "react-hook-form"

/** Hapus semua karakter non-digit dari input (kompatibel dengan koma/titik yang diketik pengguna). */
export function stripNonDigits(value: string): string {
  return value.replace(/\D/g, "")
}

/** Format string digit menjadi pemisah ribuan gaya Indonesia, mis. 13253326 → "13.253.326". */
export function formatThousands(value: string): string {
  const digits = stripNonDigits(value)
  if (digits === "") return ""
  return Number(digits).toLocaleString("id-ID")
}

interface BaseProps {
  className?: string
  placeholder?: string
  autoComplete?: string
}

interface ControlledProps extends BaseProps {
  value: string
  onValueChange: (rawDigits: string) => void
  disabled?: boolean
}

/** Input nominal tanpa react-hook-form (untuk form yang memakai useState biasa). */
export function MoneyInputControlled({ value, onValueChange, className, placeholder, autoComplete, disabled }: ControlledProps) {
  return (
    <input
      type="text"
      inputMode="numeric"
      autoComplete={autoComplete ?? "off"}
      disabled={disabled}
      value={formatThousands(value)}
      onChange={(e) => onValueChange(stripNonDigits(e.target.value))}
      placeholder={placeholder}
      className={className}
    />
  )
}

interface MoneyInputProps<T extends FieldValues> extends BaseProps {
  name: Path<T>
  control: Control<T>
}

/**
 * Input nominal terintegrasi react-hook-form + zod.
 * Menampilkan pemisah ribuan saat mengetik; nilai yang disimpan tetap angka (number).
 */
export default function MoneyInput<T extends FieldValues>({ name, control, className, placeholder, autoComplete }: MoneyInputProps<T>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <input
          type="text"
          inputMode="numeric"
          autoComplete={autoComplete ?? "off"}
          value={field.value == null || Number(field.value) === 0 ? "" : Number(field.value).toLocaleString("id-ID")}
          onChange={(e) => {
            const digits = stripNonDigits(e.target.value)
            field.onChange(digits === "" ? 0 : Number(digits))
          }}
          placeholder={placeholder}
          className={className}
        />
      )}
    />
  )
}