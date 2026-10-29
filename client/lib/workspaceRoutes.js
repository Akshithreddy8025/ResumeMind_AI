export function companySlug(company) {
  return String(company || '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export function projectRouteId(resumeId, projectIndex) {
  return encodeURIComponent(
    JSON.stringify({
      resumeId: String(resumeId),
      projectIndex
    })
  )
}

export function parseProjectRouteId(value) {
  try {
    return JSON.parse(decodeURIComponent(value))
  } catch {
    try {
      return JSON.parse(value)
    } catch {
      return null
    }
  }
}

export function skillSlug(skill) {
  return String(skill || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}
