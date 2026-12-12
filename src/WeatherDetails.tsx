import {
  formatDateAndWeekday,
  formatProbability,
  formatTemperature,
  getAdvice,
  WEATHER_FILTERS,
  type ForecastDay,
} from './weather'

type WeatherDetailsProps = {
  day: ForecastDay
  variant?: 'summary' | 'details'
}

export default function WeatherDetails({
  day,
  variant = 'details',
}: WeatherDetailsProps) {
  const { dateLabel, weekday } = formatDateAndWeekday(day.date)
  const icon = WEATHER_FILTERS.find((weather) => weather.id === day.kind)?.icon ?? '🌤️'
  const advice = variant === 'details' ? getAdvice(day) : []

  return (
    <>
      <div className="weather-card-heading">
        <div>
          <span className="weather-date">{dateLabel}</span>
          <span className="weather-weekday">{weekday}</span>
        </div>
        <span className="weather-name">
          <span aria-hidden="true">{icon}</span>
          {day.weatherName}
        </span>
      </div>

      {variant === 'summary' ? (
        <p className="weather-summary-temperature">
          최고 {formatTemperature(day.temperatureMax)}
          <span aria-hidden="true"> · </span>
          최저 {formatTemperature(day.temperatureMin)}
        </p>
      ) : (
        <>
          <div className="weather-metrics">
            <div className="weather-metric">
              <span className="weather-metric-label">최고 · 최저</span>
              <span className="weather-metric-value">
                {formatTemperature(day.temperatureMax)}
                <small>/ {formatTemperature(day.temperatureMin)}</small>
              </span>
            </div>
            <div className="weather-metric">
              <span className="weather-metric-label">체감 최고 · 최저</span>
              <span className="weather-metric-value">
                {formatTemperature(day.apparentTemperatureMax)}
                <small>/ {formatTemperature(day.apparentTemperatureMin)}</small>
              </span>
            </div>
            <div className="weather-metric">
              <span className="weather-metric-label">강수확률</span>
              <span className="weather-metric-value">{formatProbability(day.precipitationProbabilityMax)}</span>
            </div>
          </div>

          <ul className="advice-list" aria-label="날씨 조언">
            {advice.map((message) => <li key={message}>{message}</li>)}
          </ul>
        </>
      )}
    </>
  )
}
