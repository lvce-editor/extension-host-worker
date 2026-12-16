import { ExtensionManagementWorker } from '@lvce-editor/rpc-registry'
import { executeCommand } from '../ExecuteCommand/ExecuteCommand.ts'

const PlatformWeb = 1

// Require at least two scheme characters so that Windows drive letters are treated as paths.
const AbsoluteUrlPattern = /^[A-Za-z][A-Za-z\d+.-]+:/

export interface JsonValidation {
  // File name patterns, for example `.prettierrc` or `tsconfig.*.json`.
  readonly fileMatch: readonly string[]
  // Absolute schema location: a URL, or a file system path for local extensions.
  readonly url: string
}

interface JsonValidationContribution {
  readonly fileMatch?: unknown
  readonly url?: unknown
}

interface ExtensionManifest {
  readonly disabled?: boolean
  readonly jsonValidation?: unknown
  readonly path?: unknown
  readonly uri?: unknown
}

const isAbsoluteUrl = (value: string): boolean => {
  return AbsoluteUrlPattern.test(value)
}

const joinPath = (base: string, relativePath: string): string => {
  const normalizedBase = base.replaceAll('\\', '/')
  const isAbsolute = normalizedBase.startsWith('/')
  const segments: string[] = []
  for (const segment of `${normalizedBase}/${relativePath}`.split('/')) {
    if (!segment || segment === '.') {
      continue
    }
    if (segment === '..') {
      segments.pop()
      continue
    }
    segments.push(segment)
  }
  return `${isAbsolute ? '/' : ''}${segments.join('/')}`
}

const getExtensionLocation = (extension: ExtensionManifest): string => {
  if (typeof extension.uri === 'string' && extension.uri) {
    return extension.uri
  }
  if (typeof extension.path === 'string' && extension.path) {
    return extension.path
  }
  return ''
}

const resolveSchemaUrl = (extension: ExtensionManifest, url: string, platform: number): string => {
  if (isAbsoluteUrl(url)) {
    return url
  }
  const location = getExtensionLocation(extension)
  if (!location) {
    return ''
  }
  if (isAbsoluteUrl(location)) {
    return new URL(url, location.endsWith('/') ? location : `${location}/`).href
  }
  if (platform === PlatformWeb) {
    const path = joinPath(location, url)
    return new URL(path.startsWith('/') ? path : `/${path}`, globalThis.location.origin).href
  }
  return joinPath(location, url)
}

const getFileMatch = (fileMatch: unknown): readonly string[] => {
  if (typeof fileMatch === 'string') {
    return fileMatch ? [fileMatch] : []
  }
  if (Array.isArray(fileMatch)) {
    return fileMatch.filter((value): value is string => typeof value === 'string' && value !== '')
  }
  return []
}

const getExtensionJsonValidations = (extension: ExtensionManifest, platform: number): readonly JsonValidation[] => {
  if (extension.disabled || !Array.isArray(extension.jsonValidation)) {
    return []
  }
  const jsonValidations: JsonValidation[] = []
  for (const contribution of extension.jsonValidation as readonly JsonValidationContribution[]) {
    if (!contribution || typeof contribution !== 'object' || typeof contribution.url !== 'string' || !contribution.url) {
      continue
    }
    const fileMatch = getFileMatch(contribution.fileMatch)
    const url = resolveSchemaUrl(extension, contribution.url, platform)
    if (!url || fileMatch.length === 0) {
      continue
    }
    jsonValidations.push({ fileMatch, url })
  }
  return jsonValidations
}

/**
Return the `jsonValidation` contributions of all enabled extensions.

Relative schema urls are resolved against the contributing extension.
*/
export const getJsonValidations = async (): Promise<readonly JsonValidation[]> => {
  const platform = (await executeCommand('Layout.getPlatform')) as number
  const extensions = (await ExtensionManagementWorker.getAllExtensions('', platform)) as readonly ExtensionManifest[]
  return extensions.flatMap((extension) => getExtensionJsonValidations(extension, platform))
}
