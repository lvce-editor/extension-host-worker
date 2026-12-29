import type { Disposable } from '../Disposable/Disposable.ts'
import * as ExtensionApiCommandRegistry from '../ExtensionApiCommandRegistry/ExtensionApiCommandRegistry.ts'
import { ExtensionApiError } from '../ExtensionApiError/ExtensionApiError.ts'

/**
A file or folder that is about to be renamed or moved.
*/
export interface FileRename {
  readonly isFolder: boolean
  readonly newUri: string
  readonly oldUri: string
}

/**
The current content of a document that is open in an editor. It can differ from the file on disk.
*/
export interface FileRenameTextDocument {
  readonly text: string
  readonly uri: string
}

export interface FileRenameTextEdit {
  readonly deleted: number
  readonly inserted: string
  readonly offset: number
}

/**
Edits for one file. Offsets refer to the content before the rename.
For files that are moved, `uri` is the uri after the rename.
*/
export interface FileRenameEdit {
  readonly edits: readonly FileRenameTextEdit[]
  readonly uri: string
}

export interface FileRenameProvider {
  readonly id: string
  /**
  Called before the files are renamed. The returned edits are applied once the rename has succeeded.
  */
  readonly provideFileRenameEdits: (
    files: readonly FileRename[],
    textDocuments: readonly FileRenameTextDocument[],
  ) => Promise<readonly FileRenameEdit[]> | readonly FileRenameEdit[]
}

const providers = new Map<string, FileRenameProvider>()

const isOffset = (value: unknown): boolean => Number.isSafeInteger(value) && (value as number) >= 0

const validateTextEdit = (edit: Partial<FileRenameTextEdit> | undefined): void => {
  if (!edit || !isOffset(edit.offset) || !isOffset(edit.deleted) || typeof edit.inserted !== 'string') {
    throw new ExtensionApiError('invalid file rename result: text edits must have offset, deleted and inserted')
  }
}

const validateResult = (result: unknown): readonly FileRenameEdit[] => {
  if (!Array.isArray(result)) {
    throw new ExtensionApiError('invalid file rename result: edits must be of type array')
  }
  for (const item of result) {
    if (!item || typeof item.uri !== 'string' || !Array.isArray(item.edits)) {
      throw new ExtensionApiError('invalid file rename result: each item must have a uri and edits')
    }
    for (const edit of item.edits) {
      validateTextEdit(edit)
    }
  }
  return result
}

export const registerFileRenameProvider = (provider: FileRenameProvider): Disposable => {
  if (!provider || typeof provider !== 'object') {
    throw new ExtensionApiError('file rename provider is not defined')
  }
  if (typeof provider.id !== 'string' || provider.id.length === 0) {
    throw new ExtensionApiError('file rename provider is missing id')
  }
  if (typeof provider.provideFileRenameEdits !== 'function') {
    throw new ExtensionApiError(`file rename provider ${provider.id} is missing provideFileRenameEdits function`)
  }
  if (providers.has(provider.id)) {
    throw new ExtensionApiError(`file rename provider ${provider.id} is already registered`)
  }
  providers.set(provider.id, provider)
  ExtensionApiCommandRegistry.registerCommandMap(commandMap)
  return {
    dispose(): void {
      if (providers.get(provider.id) === provider) {
        providers.delete(provider.id)
      }
    },
  }
}

export const executeFileRenameProvider = async (
  id: string,
  files: readonly FileRename[],
  textDocuments: readonly FileRenameTextDocument[],
): Promise<readonly FileRenameEdit[]> => {
  const provider = providers.get(id)
  if (!provider) {
    throw new ExtensionApiError(`No file rename provider found with id ${id}`)
  }
  return validateResult(await provider.provideFileRenameEdits(files, textDocuments))
}

const commandMap = {
  'ExtensionApi.executeFileRenameProvider': executeFileRenameProvider,
}

export const resetFileRenameProviderRegistry = (): void => {
  providers.clear()
}
