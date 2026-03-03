import { useState, useEffect, useRef, useCallback } from 'react'

const DEFAULT_DEBOUNCE_MS = 400

interface DebouncedSearchInputProps {
  appliedValue: string
  onDebouncedChange: (value: string) => void
  id?: string
  placeholder?: string
  debounceMs?: number
}

/**
 * Search input that keeps its own state and only notifies parent after debounce.
 * Stops the whole page from re-rendering on every keystroke.
 */
export default function DebouncedSearchInput({
  appliedValue,
  onDebouncedChange,
  id = 'task-search',
  placeholder = 'Title, description, tags...',
  debounceMs = DEFAULT_DEBOUNCE_MS,
}: DebouncedSearchInputProps) {
  const [value, setValue] = useState(appliedValue)
  const lastSentRef = useRef(appliedValue)

  // Sync from parent only when value came from outside (e.g. popup Apply), not our own debounced update
  useEffect(() => {
    if (appliedValue !== lastSentRef.current) {
      setValue(appliedValue)
      lastSentRef.current = appliedValue
    }
  }, [appliedValue])

  // Debounce: notify parent after delay
  useEffect(() => {
    const timer = window.setTimeout(() => {
      lastSentRef.current = value
      onDebouncedChange(value)
    }, debounceMs)
    return () => window.clearTimeout(timer)
  }, [value, debounceMs, onDebouncedChange])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setValue(e.target.value)
  }, [])

  return (
    <input
      id={id}
      type="search"
      value={value}
      onChange={handleChange}
      placeholder={placeholder}
      autoComplete="off"
    />
  )
}
