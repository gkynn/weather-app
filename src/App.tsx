import { useEffect, useMemo, useState, type FormEvent, type KeyboardEvent } from 'react'
import Calendar from './Calendar'
import HourlyForecastStrip from './HourlyForecastStrip'
import KoreaMap from './KoreaMap'
import WeatherDetails from './WeatherDetails'
import WeatherEffect from './WeatherEffect'
import {
  DEFAULT_LOCATION,
  findBuiltInLocation,
  normalizeLocationName,
  type LocationOption,
} from './locations'
import {
  formatDateKey,
  getWeatherKind,
  getWeatherName,
  hasForecastData,
  isNumberOrNullArray,
  isRecord,
  isStringArray,
  WEATHER_FILTERS,
  type ForecastDay,
  type HourlyForecast,
  type WeatherFilter,
} from './weather'
import './App.css'

type SearchRequest = {
  query: string
  attempt: number
  place?: LocationOption
}

function parseGeocodingResult(value: unknown): LocationOption | null {
  if (
    !isRecord(value) ||
    typeof value.name !== 'string' ||
    typeof value.latitude !== 'number' ||
    !Number.isFinite(value.latitude) ||
    typeof value.longitude !== 'number' ||
    !Number.isFinite(value.longitude) ||
    (typeof value.country_code === 'string' && value.country_code !== 'KR')
  ) {
    return null
  }

  const province =
    typeof value.admin1 === 'string'
      ? value.admin1
      : typeof value.admin2 === 'string'
        ? value.admin2
        : '대한민국'

  return {
    name: value.name,
    province,
    latitude: value.latitude,
    longitude: value.longitude,
  }
}

function App() {
  const [today] = useState(() => formatDateKey(new Date()))
  const [query, setQuery] = useState(DEFAULT_LOCATION.name)
  const [searchRequest, setSearchRequest] = useState<SearchRequest>({
    query: DEFAULT_LOCATION.name,
    attempt: 0,
    place: DEFAULT_LOCATION,
  })
  const [location, setLocation] = useState<LocationOption | null>(null)
  const [candidates, setCandidates] = useState<LocationOption[]>([])
  const [forecast, setForecast] = useState<ForecastDay[]>([])
  const [hourlyForecast, setHourlyForecast] = useState<HourlyForecast[]>([])
  const [selectedDate, setSelectedDate] = useState(today)
  const [selectedFilter, setSelectedFilter] = useState<WeatherFilter>('all')
  const [mapOpen, setMapOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function searchLocations(name: string): Promise<LocationOption[]> {
      const params = new URLSearchParams({
        name,
        count: '10',
        language: 'ko',
        countryCode: 'KR',
      })
      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`,
        { signal: controller.signal },
      )

      if (!response.ok) {
        throw new Error(`지역 검색에 실패했습니다. (${response.status})`)
      }

      const data: unknown = await response.json()
      if (!isRecord(data)) {
        throw new Error('지역 검색 응답 형식이 올바르지 않습니다.')
      }

      const results = data.results
      if (results == null) return []
      if (!Array.isArray(results)) {
        throw new Error('지역 검색 응답 형식이 올바르지 않습니다.')
      }

      const places = results
        .map(parseGeocodingResult)
        .filter((place): place is LocationOption => place !== null)
      const normalizedQuery = normalizeLocationName(name).toLocaleLowerCase('ko-KR')

      return places.sort((first, second) => {
        const firstIsExact =
          normalizeLocationName(first.name).toLocaleLowerCase('ko-KR') === normalizedQuery
        const secondIsExact =
          normalizeLocationName(second.name).toLocaleLowerCase('ko-KR') === normalizedQuery
        return Number(secondIsExact) - Number(firstIsExact)
      })
    }

    async function loadForecast(place: LocationOption) {
      setLocation(place)
      const params = new URLSearchParams({
        latitude: String(place.latitude),
        longitude: String(place.longitude),
        daily: [
          'weather_code',
          'temperature_2m_max',
          'temperature_2m_min',
          'apparent_temperature_max',
          'apparent_temperature_min',
          'precipitation_probability_max',
        ].join(','),
        hourly: [
          'temperature_2m',
          'apparent_temperature',
          'precipitation_probability',
          'weather_code',
        ].join(','),
        timezone: 'auto',
        past_days: '31',
        forecast_days: '16',
      })
      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?${params.toString()}`,
        { signal: controller.signal },
      )

      if (!response.ok) {
        throw new Error(`날씨 정보를 불러오지 못했습니다. (${response.status})`)
      }

      const data: unknown = await response.json()
      if (!isRecord(data) || !isRecord(data.daily) || !isRecord(data.hourly)) {
        throw new Error('날씨 데이터 형식이 올바르지 않습니다.')
      }

      const dates = data.daily.time
      const dailyCodes = data.daily.weather_code
      const temperatureMax = data.daily.temperature_2m_max
      const temperatureMin = data.daily.temperature_2m_min
      const apparentTemperatureMax = data.daily.apparent_temperature_max
      const apparentTemperatureMin = data.daily.apparent_temperature_min
      const precipitationProbabilityMax = data.daily.precipitation_probability_max

      const hourlyTimes = data.hourly.time
      const hourlyTemperatures = data.hourly.temperature_2m
      const hourlyApparentTemperatures = data.hourly.apparent_temperature
      const hourlyProbabilities = data.hourly.precipitation_probability
      const hourlyCodes = data.hourly.weather_code

      if (
        !isStringArray(dates) ||
        !isNumberOrNullArray(dailyCodes) ||
        !isNumberOrNullArray(temperatureMax) ||
        !isNumberOrNullArray(temperatureMin) ||
        !isNumberOrNullArray(apparentTemperatureMax) ||
        !isNumberOrNullArray(apparentTemperatureMin) ||
        !isNumberOrNullArray(precipitationProbabilityMax) ||
        !isStringArray(hourlyTimes) ||
        !isNumberOrNullArray(hourlyTemperatures) ||
        !isNumberOrNullArray(hourlyApparentTemperatures) ||
        !isNumberOrNullArray(hourlyProbabilities) ||
        !isNumberOrNullArray(hourlyCodes)
      ) {
        throw new Error('날씨 데이터 형식이 올바르지 않습니다.')
      }

      const dailyLengths = [
        dailyCodes.length,
        temperatureMax.length,
        temperatureMin.length,
        apparentTemperatureMax.length,
        apparentTemperatureMin.length,
        precipitationProbabilityMax.length,
      ]
      const hourlyLengths = [
        hourlyTemperatures.length,
        hourlyApparentTemperatures.length,
        hourlyProbabilities.length,
        hourlyCodes.length,
      ]
      if (
        !dailyLengths.every((length) => length === dates.length) ||
        !hourlyLengths.every((length) => length === hourlyTimes.length)
      ) {
        throw new Error('날씨 데이터 형식이 올바르지 않습니다.')
      }

      setForecast(
        dates.map((date, index) => {
          const weatherCode = dailyCodes[index]
          return {
            date,
            weatherCode,
            weatherName: getWeatherName(weatherCode),
            kind: getWeatherKind(weatherCode),
            temperatureMax: temperatureMax[index],
            temperatureMin: temperatureMin[index],
            apparentTemperatureMax: apparentTemperatureMax[index],
            apparentTemperatureMin: apparentTemperatureMin[index],
            precipitationProbabilityMax: precipitationProbabilityMax[index],
          }
        }),
      )

      setHourlyForecast(
        hourlyTimes.map((time, index) => {
          const weatherCode = hourlyCodes[index]
          return {
            date: time.slice(0, 10),
            hour: Number(time.slice(11, 13)),
            weatherCode,
            weatherName: getWeatherName(weatherCode),
            temperature: hourlyTemperatures[index],
            apparentTemperature: hourlyApparentTemperatures[index],
            precipitationProbability: hourlyProbabilities[index],
          }
        }),
      )
    }

    async function loadLocationForecast() {
      setIsLoading(true)
      setNotFound(false)
      setError('')
      setCandidates([])
      setForecast([])
      setHourlyForecast([])
      setLocation(null)
      setSelectedFilter('all')
      setSelectedDate(today)

      try {
        let place = searchRequest.place ?? findBuiltInLocation(searchRequest.query)

        if (!place) {
          const results = await searchLocations(searchRequest.query)
          if (results.length === 0) {
            setNotFound(true)
            return
          }
          if (results.length > 1) {
            setCandidates(results)
            return
          }
          place = results[0]
        }

        await loadForecast(place)
      } catch (requestError) {
        if (requestError instanceof Error && requestError.name === 'AbortError') return
        setError(
          requestError instanceof TypeError
            ? 'API에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.'
            : requestError instanceof Error
              ? requestError.message
              : '날씨 정보를 불러오는 중 오류가 발생했습니다.',
        )
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    void loadLocationForecast()
    return () => controller.abort()
  }, [searchRequest, today])

  const forecastWithData = useMemo(
    () => forecast.filter(hasForecastData),
    [forecast],
  )
  const availableDates = useMemo(
    () => new Set(forecastWithData.map((day) => day.date)),
    [forecastWithData],
  )
  const selectedDay = forecastWithData.find((day) => day.date === selectedDate)
  const selectedHours = useMemo(
    () =>
      hourlyForecast
        .filter((hour) => hour.date === selectedDate && hour.hour >= 0 && hour.hour <= 23)
        .sort((first, second) => first.hour - second.hour)
        .slice(0, 24),
    [hourlyForecast, selectedDate],
  )
  const filteredForecast =
    selectedFilter === 'all'
      ? forecastWithData
      : forecastWithData.filter((day) => day.kind === selectedFilter)
  const effectKind =
    selectedFilter === 'all' ? selectedDay?.kind ?? null : selectedFilter

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const searchTerm = query.trim()
    if (!searchTerm) {
      setError('지역 이름을 입력해 주세요.')
      return
    }
    setSearchRequest((current) => ({
      query: searchTerm,
      attempt: current.attempt + 1,
    }))
  }

  function chooseCandidate(place: LocationOption) {
    setQuery(place.name)
    setSearchRequest((current) => ({
      query: place.name,
      attempt: current.attempt + 1,
      place,
    }))
  }

  function chooseMapLocation(latitude: number, longitude: number) {
    const place: LocationOption = {
      name: `선택한 위치 (${latitude.toFixed(3)}, ${longitude.toFixed(3)})`,
      province: '지도 선택',
      latitude,
      longitude,
    }
    setQuery(place.name)
    setSearchRequest((current) => ({
      query: place.name,
      attempt: current.attempt + 1,
      place,
    }))
  }

  function selectFilter(filter: WeatherFilter) {
    setSelectedFilter(filter)
    if (filter !== 'all') {
      const firstMatchingDay = forecastWithData.find((day) => day.kind === filter)
      if (firstMatchingDay) setSelectedDate(firstMatchingDay.date)
    }
  }

  function selectDate(date: string) {
    setSelectedDate(date)
    setSelectedFilter('all')
  }

  function selectForecastDay(day: ForecastDay) {
    setSelectedDate(day.date)
    setSelectedFilter('all')
  }

  function handleForecastCardKeyDown(
    event: KeyboardEvent<HTMLElement>,
    day: ForecastDay,
  ) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      selectForecastDay(day)
    }
  }

  return (
    <main className={`weather-app weather-app--${effectKind ?? 'neutral'}`}>
      <WeatherEffect kind={effectKind} />

      <header className="page-header">
        <a className="brand" href="/" aria-label="오늘의 하늘 홈">
          <span className="brand-mark" aria-hidden="true">☀</span>
          <span>오늘의 하늘</span>
        </a>
        {location && (
          <span className="location"><span aria-hidden="true">⌖</span> {location.province}</span>
        )}
      </header>

      <form className="search-form" onSubmit={submitSearch}>
        <label className="visually-hidden" htmlFor="location-search">지역 검색</label>
        <input
          id="location-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="서울특별시 또는 다른 지역을 입력하세요"
        />
        <button type="submit" disabled={isLoading}>검색</button>
        <button
          type="button"
          className="map-button"
          aria-label="지도에서 위치 선택"
          title="지도에서 위치 선택"
          onClick={() => setMapOpen(true)}
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M3.5 6.5 8.5 4l7 2.5L20.5 4v13.5L15.5 20l-7-2.5-5 2.5V6.5Z"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <path d="M8.5 4v13.5M15.5 6.5V20" stroke="currentColor" strokeWidth="1.7" />
            <path
              d="M12 9.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm0 7s4-4.1 4-7a4 4 0 1 0-8 0c0 2.9 4 7 4 7Z"
              fill="currentColor"
              stroke="white"
              strokeWidth="1.1"
            />
          </svg>
        </button>
      </form>

      {mapOpen && (
        <KoreaMap
          onSelectLocation={chooseMapLocation}
          onClose={() => setMapOpen(false)}
        />
      )}

      {candidates.length > 0 && (
        <section className="candidate-panel" aria-label="검색한 지역 선택">
          <h2>지역을 선택해 주세요</h2>
          <p>같은 이름의 지역이 여러 곳 검색됐어요.</p>
          <div className="candidate-list">
            {candidates.map((place) => (
              <button
                type="button"
                className="candidate-button"
                key={`${place.latitude},${place.longitude}`}
                onClick={() => chooseCandidate(place)}
              >
                <span>{place.name}</span>
                <small>{place.province}</small>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="intro" aria-labelledby="page-title">
        <p className="eyebrow">WEATHER · OPEN-METEO</p>
        <h1 id="page-title">{location ? `${location.name}의 날씨` : `${searchRequest.query}의 날씨`}</h1>
        <p className="subtitle">날씨와 날짜를 선택해 자세한 예보와 조언을 확인해 보세요.</p>
      </section>

      <Calendar
        selectedDate={selectedDate}
        today={today}
        availableDates={availableDates}
        onSelectDate={selectDate}
      />

      <section className="forecast-panel" aria-label="날씨별 예보">
        <div className="filter-heading">
          <h2>어떤 날씨를 찾으세요?</h2>
          <span>날씨 종류를 선택해 주세요</span>
        </div>
        <div className="filter-list" role="group" aria-label="날씨 종류 선택">
          <button
            type="button"
            className={`filter-button filter-all${selectedFilter === 'all' ? ' is-selected' : ''}`}
            aria-pressed={selectedFilter === 'all'}
            onClick={() => selectFilter('all')}
          >
            전체
          </button>
          {WEATHER_FILTERS.map((weather) => (
            <button
              type="button"
              key={weather.id}
              className={`filter-button${selectedFilter === weather.id ? ' is-selected' : ''}`}
              aria-pressed={selectedFilter === weather.id}
              onClick={() => selectFilter(weather.id)}
            >
              <span aria-hidden="true">{weather.icon}</span>
              {weather.label}
            </button>
          ))}
        </div>

        <div className="results-heading">
          <h2>{selectedFilter === 'all' ? '날짜별 예보' : `${WEATHER_FILTERS.find((item) => item.id === selectedFilter)?.label}인 날`}</h2>
          {!isLoading && !error && !notFound && candidates.length === 0 && (
            <span>{filteredForecast.length}일</span>
          )}
        </div>

        {isLoading ? (
          <p className="message" role="status">날씨 정보를 불러오는 중이에요...</p>
        ) : error ? (
          <p className="message error-message" role="alert">{error}</p>
        ) : notFound ? (
          <p className="message" role="status">지역을 찾을 수 없어요</p>
        ) : candidates.length > 0 ? (
          <p className="message">위 후보 중에서 지역을 선택해 주세요.</p>
        ) : filteredForecast.length > 0 ? (
          <div className="forecast-list">
            {filteredForecast.map((day) => (
              <article
                className={`forecast-card${selectedDate === day.date ? ' is-selected' : ''}`}
                key={day.date}
                role="button"
                tabIndex={0}
                aria-pressed={selectedDate === day.date}
                aria-label={`${day.date} ${day.weatherName} 예보 선택`}
                onClick={() => selectForecastDay(day)}
                onKeyDown={(event) => handleForecastCardKeyDown(event, day)}
              >
                <WeatherDetails day={day} variant="summary" />
              </article>
            ))}
          </div>
        ) : (
          <p className="message">선택한 날씨의 예보가 없어요. 다른 날씨를 선택해 보세요.</p>
        )}
      </section>

      <section className="selected-day-panel" aria-labelledby="selected-day-title">
        <div className="section-title-row">
          <div>
            <p className="section-eyebrow">SELECTED DAY</p>
            <h2 id="selected-day-title">선택한 날짜 예보</h2>
          </div>
        </div>
        {isLoading ? (
          <p className="unavailable-forecast" role="status">날씨 정보를 불러오는 중이에요...</p>
        ) : error ? (
          <p className="unavailable-forecast error-message" role="alert">{error}</p>
        ) : selectedDay ? (
          <>
            <WeatherDetails day={selectedDay} />
            <HourlyForecastStrip hours={selectedHours} />
          </>
        ) : (
          <p className="unavailable-forecast">예보가 제공되지 않는 날짜예요</p>
        )}
      </section>

      <footer className="page-footer">
        <span>{location ? `${location.province} · ${location.name}` : '지역을 검색해 주세요'}</span>
        <span>Weather data by Open-Meteo</span>
      </footer>
    </main>
  )
}

export default App
