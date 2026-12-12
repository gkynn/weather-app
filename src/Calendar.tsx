import { useState } from 'react'
import { formatDateKey } from './weather'
import './Calendar.css'

type CalendarProps = {
  selectedDate: string
  today: string
  availableDates: ReadonlySet<string>
  onSelectDate: (date: string) => void
}

const weekdays = ['일', '월', '화', '수', '목', '금', '토']

export default function Calendar({
  selectedDate,
  today,
  availableDates,
  onSelectDate,
}: CalendarProps) {
  const [now] = useState(() => new Date())
  const year = now.getFullYear()
  const month = now.getMonth()
  // 앞의 빈 칸과 이달의 날짜 수를 계산해 달력 그리드를 만듭니다.
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstWeekday = new Date(year, month, 1).getDay()
  const monthLabel = new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: 'long',
  }).format(now)

  return (
    <section className="calendar-panel" aria-labelledby="calendar-title">
      <div className="section-title-row">
        <div>
          <p className="section-eyebrow">CALENDAR</p>
          <h2 id="calendar-title">이번 달 달력</h2>
        </div>
        <span className="calendar-month">{monthLabel}</span>
      </div>

      <div className="calendar-grid" role="grid" aria-label={`${monthLabel} 날씨 달력`}>
        {weekdays.map((weekday, index) => (
          <span
            className={`calendar-weekday${index === 0 ? ' sunday' : ''}${index === 6 ? ' saturday' : ''}`}
            role="columnheader"
            key={weekday}
          >
            {weekday}
          </span>
        ))}
        {Array.from({ length: firstWeekday }, (_, index) => (
          <span className="calendar-empty" role="gridcell" aria-hidden="true" key={`empty-${index}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, index) => {
          const day = index + 1
          const date = formatDateKey(new Date(year, month, day))
          const hasForecast = availableDates.has(date)
          const isToday = today === date
          const isSelected = selectedDate === date

          return (
            <button
              type="button"
              role="gridcell"
              className={[
                'calendar-day',
                isToday ? 'is-today' : '',
                isSelected ? 'is-selected' : '',
                hasForecast ? 'has-forecast' : '',
              ].filter(Boolean).join(' ')}
              aria-label={`${year}년 ${month + 1}월 ${day}일${hasForecast ? ' 예보 있음' : ' 예보 없음'}`}
              aria-pressed={isSelected}
              key={date}
              onClick={() => onSelectDate(date)}
            >
              <span>{day}</span>
              {hasForecast && <span className="calendar-forecast-dot" aria-hidden="true" />}
            </button>
          )
        })}
      </div>
      <p className="calendar-legend"><span aria-hidden="true" /> 예보가 있는 날</p>
    </section>
  )
}
