'use client'

import { useState } from 'react'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { pt } from 'date-fns/locale/pt'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/shared/utils'

interface DateRangePickerProps {
  id?: string
  /** YYYY-MM-DD, or empty when nothing is selected */
  start: string
  /** YYYY-MM-DD, or empty when nothing is selected */
  end: string
  /** Called only with complete, ordered ranges */
  onChange: (start: string, end: string) => void
  disabled?: boolean
  invalid?: boolean
}

const toISODate = (date: Date): string => format(date, 'yyyy-MM-dd')
const toDisplayDate = (iso: string): string => format(parseISO(iso), 'dd/MM/yyyy')

const DateRangePicker = ({ id, start, end, onChange, disabled, invalid }: DateRangePickerProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const [draftStart, setDraftStart] = useState<string | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)

  const days = eachDayOfInterval({
    start: startOfWeek(month, { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
  })

  // ISO dates sort chronologically as plain strings
  const [rangeStart, rangeEnd] = draftStart ? [draftStart, hovered ?? draftStart].sort() : [start, end]

  const handleClose = () => {
    setIsOpen(false)
    setDraftStart(null)
    setHovered(null)
  }

  const handleToggle = () => {
    if (isOpen) {
      handleClose()
      return
    }
    if (start) setMonth(startOfMonth(parseISO(start)))
    setIsOpen(true)
  }

  const handleSelect = (from: string, to: string) => {
    const [first, last] = [from, to].sort()
    onChange(first, last)
    handleClose()
  }

  const handleDayClick = (iso: string) => {
    if (!draftStart) {
      setDraftStart(iso)
      return
    }
    handleSelect(draftStart, iso)
  }

  return (
    <div
      className="space-y-2"
      onKeyDown={(e) => {
        if (e.key === 'Escape') handleClose()
      }}
    >
      <button
        id={id}
        type="button"
        onClick={handleToggle}
        disabled={disabled}
        aria-expanded={isOpen}
        className={cn(
          'flex w-full items-center gap-2 rounded-md border bg-background p-2 text-left disabled:opacity-50',
          invalid && 'border-destructive'
        )}
      >
        <CalendarDays className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        {start && end ? (
          <span>{toDisplayDate(start)} – {toDisplayDate(end)}</span>
        ) : (
          <span className="text-muted-foreground">Selecione o período...</span>
        )}
      </button>

      {isOpen && (
        <div className="w-full max-w-xs rounded-md border bg-popover p-3 text-popover-foreground shadow-md">
          <div className="mb-2 flex items-center justify-between">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setMonth(addMonths(month, -1))}
              aria-label="Mês anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm font-medium first-letter:uppercase" aria-live="polite">
              {format(month, 'MMMM yyyy', { locale: pt })}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setMonth(addMonths(month, 1))}
              aria-label="Mês seguinte"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid grid-cols-7 gap-y-1 text-center text-sm" onMouseLeave={() => setHovered(null)}>
            {days.slice(0, 7).map((day) => (
              <span key={day.getDay()} className="text-xs text-muted-foreground" aria-hidden="true">
                {format(day, 'EEEEE', { locale: pt })}
              </span>
            ))}
            {days.map((day) => {
              const iso = toISODate(day)
              const isEdge = iso === rangeStart || iso === rangeEnd
              const isInRange = Boolean(rangeStart) && iso >= rangeStart && iso <= rangeEnd
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => handleDayClick(iso)}
                  onMouseEnter={() => setHovered(iso)}
                  onFocus={() => setHovered(iso)}
                  aria-label={format(day, "d 'de' MMMM 'de' yyyy", { locale: pt })}
                  aria-pressed={isInRange}
                  className={cn(
                    'h-9 hover:bg-accent hover:text-accent-foreground',
                    !isSameMonth(day, month) && 'text-muted-foreground opacity-50',
                    isInRange && 'bg-accent text-accent-foreground',
                    isEdge && 'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground',
                    iso === rangeStart && 'rounded-l-md',
                    iso === rangeEnd && 'rounded-r-md'
                  )}
                >
                  {format(day, 'd')}
                </button>
              )
            })}
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground" aria-live="polite">
              {draftStart ? 'Selecione a data de fim' : 'Selecione a data de início'}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleSelect(toISODate(month), toISODate(endOfMonth(month)))}
            >
              Mês inteiro
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export { DateRangePicker }
