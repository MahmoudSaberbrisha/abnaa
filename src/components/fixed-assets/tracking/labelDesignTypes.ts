import { type LabelSize } from "./labelTemplates"

export interface LabelDesignOptions {
  showLogo: boolean
  showName: boolean
  showCode: boolean
  showMiniCode: boolean
  showDepartment: boolean
  showLocation: boolean
  showSerial: boolean
  showCategory: boolean
}

export const defaultLabelDesign: LabelDesignOptions = {
  showLogo: true,
  showName: true,
  showCode: true,
  showMiniCode: true,
  showDepartment: true,
  showLocation: true,
  showSerial: true,
  showCategory: true,
}

export interface SavedLabelTemplate {
  id: string
  name: string
  design: LabelDesignOptions
  labelSize: LabelSize
  createdAt: string
}

const STORAGE_KEY = "label-design-templates"

export function getSavedTemplates(): SavedLabelTemplate[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function saveTemplate(name: string, design: LabelDesignOptions, labelSize: LabelSize): SavedLabelTemplate {
  const templates = getSavedTemplates()
  const newTemplate: SavedLabelTemplate = {
    id: crypto.randomUUID(),
    name,
    design,
    labelSize,
    createdAt: new Date().toISOString(),
  }
  templates.push(newTemplate)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(templates))
  return newTemplate
}

export function deleteTemplate(id: string) {
  const templates = getSavedTemplates().filter(t => t.id !== id)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(templates))
}
