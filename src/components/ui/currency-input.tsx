"use client"

import { useState, ChangeEvent, InputHTMLAttributes } from "react"

interface CurrencyInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  value: number | string | undefined
  onChange: (value: number | undefined) => void
}

export default function CurrencyInput({ value, onChange, ...props }: CurrencyInputProps) {
  const [displayValue, setDisplayValue] = useState(
    value ? new Intl.NumberFormat("id-ID").format(Number(value)) : ""
  )

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value.replace(/\D/g, "")
    if (!rawVal) {
      setDisplayValue("")
      onChange(undefined)
      return
    }
    const num = parseInt(rawVal, 10)
    setDisplayValue(new Intl.NumberFormat("id-ID").format(num))
    onChange(num)
  }

  return (
    <input
      {...props}
      type="text"
      value={displayValue}
      onChange={handleChange}
    />
  )
}
