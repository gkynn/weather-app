import {
  formatProbability,
  formatTemperature,
  getWeatherKind,
  WEATHER_FILTERS,
  type HourlyForecast,
} from './weather'
import './HourlyForecastStrip.css'

type HourlyForecastStripProps = {
  hours: HourlyForecast[]
}

export default function HourlyForecastStrip({ hours }: HourlyForecastStripProps) {
  return (
    <section className="hourly-section" aria-labelledby="hourly-title">
      <div className="hourly-heading">
        <h3 id="hourly-title">시간대별 날씨</h3>
        <span>0시 — 23시</span>
      </div>
      {hours.length > 0 ? (
        <div className="hourly-list" aria-label="선택한 날짜의 시간별 예보">
          {hours.map((hour) => {
            const kind = getWeatherKind(hour.weatherCode)
            const icon = WEATHER_FILTERS.find((weather) => weather.id === kind)?.icon ?? '🌤️'

            return (
              <article className="hourly-card" key={`${hour.date}-${hour.hour}`}>
                <span className="hourly-time">{hour.hour}시</span>
                <span className="hourly-icon" aria-hidden="true">{icon}</span>
                <span className="hourly-weather">{hour.weatherName}</span>
                <span className="hourly-temperature">{formatTemperature(hour.temperature)}</span>
                <span className="hourly-meta">
                  체감 {formatTemperature(hour.apparentTemperature)}
                </span>
                <span className="hourly-meta">
                  강수 {formatProbability(hour.precipitationProbability)}
                </span>
              </article>
            )
          })}
        </div>
      ) : (
        <p className="hourly-empty">시간별 예보가 제공되지 않는 날짜예요.</p>
      )}
    </section>
  )
}
