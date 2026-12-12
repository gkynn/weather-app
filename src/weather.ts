export const WEATHER_FILTERS = [
  { id: 'sunny', label: '맑음', icon: '☀️' },
  { id: 'cloudy', label: '구름', icon: '☁️' },
  { id: 'fog', label: '안개', icon: '🌫️' },
  { id: 'rain', label: '비', icon: '🌧️' },
  { id: 'snow', label: '눈', icon: '❄️' },
  { id: 'storm', label: '뇌우', icon: '⛈️' },
] as const

export type FilterWeatherKind = (typeof WEATHER_FILTERS)[number]['id']
export type WeatherKind = FilterWeatherKind | 'other'
export type WeatherFilter = 'all' | FilterWeatherKind

export type ForecastDay = {
  date: string
  weatherCode: number | null
  weatherName: string
  kind: WeatherKind
  temperatureMax: number | null
  temperatureMin: number | null
  apparentTemperatureMax: number | null
  apparentTemperatureMin: number | null
  precipitationProbabilityMax: number | null
}

export type HourlyForecast = {
  date: string
  hour: number
  weatherCode: number | null
  weatherName: string
  temperature: number | null
  apparentTemperature: number | null
  precipitationProbability: number | null
}

export function hasForecastData(day: ForecastDay): boolean {
  return (
    day.weatherCode !== null ||
    day.temperatureMax !== null ||
    day.temperatureMin !== null ||
    day.apparentTemperatureMax !== null ||
    day.apparentTemperatureMin !== null
  )
}

// Open-Meteo uses WMO weather codes. These groups keep the filter labels simple.
export function getWeatherKind(code: number | null): WeatherKind {
  if (code === null) return 'other'
  if (code === 0 || code === 1) return 'sunny'
  if (code === 2 || code === 3) return 'cloudy'
  if (code === 45 || code === 48) return 'fog'
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow'
  if (code === 95 || code === 96 || code === 99) return 'storm'
  return 'other'
}

export function getWeatherName(code: number | null): string {
  if (code === null) return '날씨 정보 없음'
  switch (code) {
    case 0:
      return '맑음'
    case 1:
      return '대체로 맑음'
    case 2:
      return '부분적으로 흐림'
    case 3:
      return '흐림'
    case 45:
    case 48:
      return '안개'
    case 51:
    case 53:
    case 55:
      return '이슬비'
    case 56:
    case 57:
      return '어는 이슬비'
    case 61:
    case 63:
    case 65:
      return '비'
    case 66:
    case 67:
      return '어는 비'
    case 71:
    case 73:
    case 75:
      return '눈'
    case 77:
      return '싸락눈'
    case 80:
    case 81:
    case 82:
      return '소나기'
    case 85:
    case 86:
      return '눈 소나기'
    case 95:
      return '뇌우'
    case 96:
    case 99:
      return '우박 동반 뇌우'
    default:
      return '알 수 없는 날씨'
  }
}

export function formatDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function formatDateAndWeekday(dateString: string) {
  const [year, month, day] = dateString.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return {
    dateLabel: `${month}월 ${day}일`,
    weekday: new Intl.DateTimeFormat('ko-KR', { weekday: 'long' }).format(date),
  }
}

function chooseAdvice(options: string[], date: string, ruleIndex: number): string {
  // 날짜를 기준으로 문장을 골라 화면을 다시 그려도 문구가 바뀌지 않게 합니다.
  const dateSeed = [...date].reduce((total, character) => total + character.charCodeAt(0), 0)
  return options[(dateSeed + ruleIndex) % options.length]
}

export function getAdvice(day: ForecastDay): string[] {
  const advice: string[] = []
  const feelsLikeMin = day.apparentTemperatureMin
  const feelsLikeMax = day.apparentTemperatureMax
  const high = day.temperatureMax
  const probability = day.precipitationProbabilityMax

  if (feelsLikeMin !== null && feelsLikeMin < 10) {
    advice.push(
      chooseAdvice(
        ['아침저녁으로 쌀쌀해요. 가벼운 겉옷을 챙기세요.', '체감온도가 낮으니 따뜻한 옷을 준비해 주세요.'],
        day.date,
        0,
      ),
    )
  }

  if (feelsLikeMin !== null && feelsLikeMin <= 0) {
    advice.push(
      chooseAdvice(
        ['영하의 추위가 예상돼요. 두꺼운 외투와 장갑을 챙기세요.', '체감온도가 영하로 내려가요. 방한 외투와 장갑이 필요해요.'],
        day.date,
        1,
      ),
    )
  }

  if (
    day.kind === 'rain' ||
    day.kind === 'storm' ||
    (probability !== null && probability >= 60)
  ) {
    advice.push(
      chooseAdvice(
        ['비 소식이 있어요. 외출할 때 우산을 챙기세요.', '강수 가능성이 높아요. 우산을 준비해 주세요.'],
        day.date,
        2,
      ),
    )
  }

  if (day.kind === 'snow') {
    advice.push(
      chooseAdvice(
        ['눈길이 미끄러울 수 있어요. 따뜻하게 입고 조심히 걸으세요.', '눈이 올 수 있으니 미끄럼에 주의하고 보온에 신경 써 주세요.'],
        day.date,
        3,
      ),
    )
  }

  if (feelsLikeMax !== null && feelsLikeMax >= 30) {
    advice.push(
      chooseAdvice(
        ['더운 날씨가 예상돼요. 물을 자주 마시고 더위를 조심하세요.', '체감온도가 높아요. 물을 챙기고 햇볕 아래 오래 머물지 마세요.'],
        day.date,
        4,
      ),
    )
  }

  if (
    day.kind === 'sunny' &&
    probability !== null &&
    probability < 30 &&
    high !== null &&
    high >= 15 &&
    high <= 25
  ) {
    advice.push(
      chooseAdvice(
        ['산뜻한 날씨예요. 가볍게 산책이나 나들이를 즐겨 보세요.', '맑고 기분 좋은 날이에요. 바깥 산책을 추천해요.'],
        day.date,
        5,
      ),
    )
  }

  if (advice.length === 0) advice.push('외출 전 예보를 확인하고 편안한 하루 보내세요.')
  return advice
}

export function formatTemperature(value: number | null): string {
  return value === null ? '—' : `${Math.round(value)}°`
}

export function formatProbability(value: number | null): string {
  return value === null ? '—' : `${Math.round(value)}%`
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

export function isNumberOrNullArray(value: unknown): value is (number | null)[] {
  return (
    Array.isArray(value) &&
    value.every((item) => item === null || (typeof item === 'number' && Number.isFinite(item)))
  )
}
