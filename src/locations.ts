export type LocationOption = {
  name: string
  province: string
  latitude: number
  longitude: number
}

export const DEFAULT_LOCATION: LocationOption = {
  name: '서울특별시',
  province: '서울특별시',
  latitude: 37.5665,
  longitude: 126.978,
}

// Major cities use trusted coordinates first, avoiding similarly named villages.
export const BUILT_IN_LOCATIONS: LocationOption[] = [
  DEFAULT_LOCATION,
  { name: '부산', province: '부산광역시', latitude: 35.1796, longitude: 129.0756 },
  { name: '대구', province: '대구광역시', latitude: 35.8714, longitude: 128.6014 },
  { name: '인천', province: '인천광역시', latitude: 37.4563, longitude: 126.7052 },
  { name: '광주', province: '광주광역시', latitude: 35.1595, longitude: 126.8526 },
  { name: '대전', province: '대전광역시', latitude: 36.3504, longitude: 127.3845 },
  { name: '울산', province: '울산광역시', latitude: 35.5384, longitude: 129.3114 },
  { name: '세종', province: '세종특별자치시', latitude: 36.4801, longitude: 127.289 },
  { name: '수원', province: '경기도', latitude: 37.2636, longitude: 127.0286 },
  { name: '성남', province: '경기도', latitude: 37.4201, longitude: 127.1262 },
  { name: '고양', province: '경기도', latitude: 37.6584, longitude: 126.832 },
  { name: '용인', province: '경기도', latitude: 37.2411, longitude: 127.1776 },
  { name: '의정부', province: '경기도', latitude: 37.7381, longitude: 127.0337 },
  { name: '안양', province: '경기도', latitude: 37.3943, longitude: 126.9568 },
  { name: '부천', province: '경기도', latitude: 37.5034, longitude: 126.766 },
  { name: '안산', province: '경기도', latitude: 37.3219, longitude: 126.8309 },
  { name: '평택', province: '경기도', latitude: 36.9921, longitude: 127.1129 },
  { name: '춘천', province: '강원특별자치도', latitude: 37.8813, longitude: 127.7298 },
  { name: '강릉', province: '강원특별자치도', latitude: 37.7519, longitude: 128.8761 },
  { name: '속초', province: '강원특별자치도', latitude: 38.207, longitude: 128.5918 },
  { name: '원주', province: '강원특별자치도', latitude: 37.3422, longitude: 127.9202 },
  { name: '청주', province: '충청북도', latitude: 36.6424, longitude: 127.489 },
  { name: '충주', province: '충청북도', latitude: 36.991, longitude: 127.9259 },
  { name: '제천', province: '충청북도', latitude: 37.1326, longitude: 128.191 },
  { name: '천안', province: '충청남도', latitude: 36.8151, longitude: 127.1139 },
  { name: '공주', province: '충청남도', latitude: 36.4465, longitude: 127.119 },
  { name: '서산', province: '충청남도', latitude: 36.7848, longitude: 126.4503 },
  { name: '전주', province: '전북특별자치도', latitude: 35.8242, longitude: 127.148 },
  { name: '군산', province: '전북특별자치도', latitude: 35.9676, longitude: 126.7369 },
  { name: '익산', province: '전북특별자치도', latitude: 35.9483, longitude: 126.9577 },
  { name: '남원', province: '전북특별자치도', latitude: 35.4164, longitude: 127.3904 },
  { name: '목포', province: '전라남도', latitude: 34.8118, longitude: 126.3922 },
  { name: '여수', province: '전라남도', latitude: 34.7604, longitude: 127.6622 },
  { name: '순천', province: '전라남도', latitude: 34.9506, longitude: 127.4872 },
  { name: '광양', province: '전라남도', latitude: 34.9407, longitude: 127.6959 },
  { name: '포항', province: '경상북도', latitude: 36.019, longitude: 129.3435 },
  { name: '경주', province: '경상북도', latitude: 35.8562, longitude: 129.2247 },
  { name: '안동', province: '경상북도', latitude: 36.5684, longitude: 128.7294 },
  { name: '구미', province: '경상북도', latitude: 36.1195, longitude: 128.3446 },
  { name: '창원', province: '경상남도', latitude: 35.2281, longitude: 128.6811 },
  { name: '진주', province: '경상남도', latitude: 35.1798, longitude: 128.1076 },
  { name: '김해', province: '경상남도', latitude: 35.2285, longitude: 128.8894 },
  { name: '통영', province: '경상남도', latitude: 34.8544, longitude: 128.433 },
  { name: '제주', province: '제주특별자치도', latitude: 33.4996, longitude: 126.5312 },
  { name: '서귀포', province: '제주특별자치도', latitude: 33.2541, longitude: 126.5601 },
]

export function normalizeLocationName(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, '')
    .replace(/(특별자치도|특별자치시|특별시|광역시|시|군|구|도)$/u, '')
}

function getAddressField(address: Record<string, unknown>, fields: string[]): string | null {
  for (const field of fields) {
    const value = address[field]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function getNominatimLocation(
  value: unknown,
  searchQuery?: string,
): LocationOption | null {
  if (!isRecord(value) || !isRecord(value.address)) return null

  const address = value.address
  const latitude = Number(value.lat)
  const longitude = Number(value.lon)
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null

  const province =
    getAddressField(address, ['province', 'state']) ??
    getAddressField(address, ['city'])
  if (!province) return null

  const resultName =
    'name' in value && typeof value.name === 'string' ? value.name.trim() : ''
  const normalizedQuery = searchQuery ? normalizeLocationName(searchQuery) : ''
  const normalizedResultName = normalizeLocationName(resultName)
  const exactResultName =
    normalizedQuery &&
    normalizedResultName &&
    normalizedQuery.toLocaleLowerCase('ko-KR') ===
      normalizedResultName.toLocaleLowerCase('ko-KR')
      ? resultName
      : null
  const addressName =
    getAddressField(address, [
      'city_district',
      'borough',
      'county',
      'district',
      'municipality',
      'city',
      'town',
      'village',
    ]) ??
    getAddressField(address, ['quarter', 'suburb', 'neighbourhood', 'hamlet', 'island'])
  const name = exactResultName ?? addressName
  if (!name) return null

  return { name, province, latitude, longitude }
}

export function findBuiltInLocation(query: string): LocationOption | undefined {
  const normalizedQuery = normalizeLocationName(query)
  return BUILT_IN_LOCATIONS.find(
    (location) => normalizeLocationName(location.name) === normalizedQuery,
  )
}
