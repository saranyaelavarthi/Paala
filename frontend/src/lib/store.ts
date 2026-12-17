// Fields saved on this phone. A volunteer can keep several.
// The secret token never leaves this browser except in the X-Field-Token header.
export type SavedField = {
  field_id: string
  token: string
  district: string
  crop: string
  stage: string
  label?: string
}

const KEY = 'paala.fields'

export function loadFields(): SavedField[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

function save(list: SavedField[]) {
  localStorage.setItem(KEY, JSON.stringify(list))
}

export function addField(f: SavedField): SavedField[] {
  const list = [...loadFields().filter((x) => x.field_id !== f.field_id), f]
  save(list)
  return list
}

export function removeField(id: string): SavedField[] {
  const list = loadFields().filter((x) => x.field_id !== id)
  save(list)
  return list
}

export function getField(id: string): SavedField | undefined {
  return loadFields().find((x) => x.field_id === id)
}

// The private link: opening it on another phone saves the field there.
export function privateLink(f: SavedField, origin = window.location.origin): string {
  const p = new URLSearchParams({ t: f.token, d: f.district, c: f.crop, s: f.stage })
  return `${origin}/#/app/field/${f.field_id}?${p.toString()}`
}

export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`
}
