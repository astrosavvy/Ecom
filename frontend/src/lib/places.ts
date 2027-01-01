const API_BASE = (import.meta.env.VITE_API_BASE || 'https://api.younoya.com').replace(/\/+$/, '')
const PUBLISHABLE_KEY =
  import.meta.env.VITE_PUBLISHABLE_KEY ||
  'pk_d4577228b532cf8c81a5b63e898652da2dbaf9730acd3f8f449ccda1f8482c75'

export type PlaceOption = {
  id: string
  label: string
  lat: number
  lon: number
  timezone: string
  country?: string
}

type BackendPlace = {
  id?: number | string
  name?: string
  region?: string
  country?: string
  lat?: number | string
  lng?: number | string
  lon?: number | string
  timezone?: string
}

type PlacesApiResponse = {
  places?: BackendPlace[]
  message?: string
}

function formatPlaceLabel(name: string, region: string, country: string): string {
  const parts: string[] = []
  for (const raw of [name, region, country]) {
    const part = raw.trim()
    if (!part) continue
    if (parts.some((existing) => existing.toLowerCase() === part.toLowerCase())) continue
    parts.push(part)
  }
  return parts.join(', ')
}

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<PlaceOption[]> {
  const trimmed = query.trim().slice(0, 90)
  if (trimmed.length < 3) {
    return []
  }

  const url = `${API_BASE}/store/gift-guide/places?q=${encodeURIComponent(trimmed)}`
  const timeoutSignal = AbortSignal.timeout(12_000)
  const combinedSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal

  let response: Response
  try {
    response = await fetch(url, {
      method: 'GET',
      credentials: 'omit',
      headers: {
        'x-publishable-api-key': PUBLISHABLE_KEY,
      },
      signal: combinedSignal,
    })
  } catch (err) {
    if (signal?.aborted) throw err
    throw new Error("Place search isn't responding. Try again.")
  }

  let data: PlacesApiResponse = {}
  try {
    data = (await response.json()) as PlacesApiResponse
  } catch {
    if (!response.ok) {
      throw new Error(`Place search failed (${response.status}).`)
    }
    throw new Error("Place search isn't responding. Try again.")
  }

  if (!response.ok) {
    throw new Error(data.message || `Place search failed (${response.status}).`)
  }

  const rawPlaces = Array.isArray(data.places) ? data.places : []
  const normalized: PlaceOption[] = []

  for (const item of rawPlaces) {
    const lat = Number(item.lat)
    const lon = Number(item.lng ?? item.lon)
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) continue

    const timezone = typeof item.timezone === 'string' ? item.timezone.trim() : ''
    if (!timezone) continue

    const name = typeof item.name === 'string' ? item.name.trim() : ''
    const region = typeof item.region === 'string' ? item.region.trim() : ''
    const country = typeof item.country === 'string' ? item.country.trim() : ''
    const label = formatPlaceLabel(name, region, country)
    if (!label) continue

    const id =
      item.id !== undefined && item.id !== null && String(item.id).trim() !== ''
        ? String(item.id)
        : `${lat.toFixed(4)}:${lon.toFixed(4)}`

    normalized.push({
      id,
      label,
      lat,
      lon,
      timezone,
      ...(country ? { country } : {}),
    })
  }

  return normalized
}
