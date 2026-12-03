import type { Disposable } from '../Disposable/Disposable.ts'
import * as ExtensionApiCommandRegistry from '../ExtensionApiCommandRegistry/ExtensionApiCommandRegistry.ts'
import { ExtensionApiError } from '../ExtensionApiError/ExtensionApiError.ts'

export interface LanguageProvider {
  readonly id: string
  readonly languageId: string
  readonly [key: string]: unknown
}

export interface DocumentSymbol {
  readonly children?: readonly DocumentSymbol[]
  readonly detail?: string
  readonly endOffset: number
  readonly kind: number | string
  readonly name: string
  readonly selectionEndOffset: number
  readonly selectionStartOffset: number
  readonly startOffset: number
}

export interface DocumentSymbolTextDocument {
  readonly documentId?: number
  readonly languageId: string
  readonly text: string
  readonly uri: string
}

export interface DocumentSymbolProvider extends LanguageProvider {
  readonly provideDocumentSymbols: (textDocument: DocumentSymbolTextDocument) => Promise<readonly DocumentSymbol[]> | readonly DocumentSymbol[]
}

export type LanguageProviderTextDocument = DocumentSymbolTextDocument

type MaybePromise<T> = Promise<T> | T

/**
 * A foldable region. `start` and `end` are zero-based line indices. The start line stays visible when folded.
 */
export interface FoldingRange {
  readonly end: number
  readonly kind?: 'comment' | 'imports' | 'region'
  readonly start: number
}

export interface FoldingRangeProvider extends LanguageProvider {
  readonly provideFoldingRanges: (textDocument: LanguageProviderTextDocument) => MaybePromise<readonly FoldingRange[]>
}

export interface DocumentHighlight {
  readonly endOffset: number
  readonly kind?: 'read' | 'text' | 'write'
  readonly startOffset: number
}

export interface DocumentHighlightProvider extends LanguageProvider {
  readonly provideDocumentHighlights: (textDocument: LanguageProviderTextDocument, offset: number) => MaybePromise<readonly DocumentHighlight[]>
}

export interface LinkedEditingRange {
  readonly endOffset: number
  readonly startOffset: number
}

export interface LinkedEditingRanges {
  readonly ranges: readonly LinkedEditingRange[]
  /**
   * Optional regular expression source describing valid content of a linked range. Edits producing other content end linked editing.
   */
  readonly wordPattern?: string
}

export interface LinkedEditingRangeProvider extends LanguageProvider {
  readonly provideLinkedEditingRanges: (textDocument: LanguageProviderTextDocument, offset: number) => MaybePromise<LinkedEditingRanges | undefined>
}

export interface DocumentLink {
  readonly endOffset: number
  readonly startOffset: number
  /**
   * Absolute uri or url the link opens.
   */
  readonly target: string
  readonly tooltip?: string
}

export interface DocumentLinkProvider extends LanguageProvider {
  readonly provideDocumentLinks: (textDocument: LanguageProviderTextDocument) => MaybePromise<readonly DocumentLink[]>
}

type ProviderMethod = (...args: readonly unknown[]) => unknown

const providers: Record<string, LanguageProvider[]> = Object.create(null)

const getProvider = (kind: string, languageId: string): LanguageProvider | undefined => {
  return providers[kind]?.find((provider) => provider.languageId === languageId)
}

const registerProvider = (kind: string, provider: LanguageProvider, requiredMethods: readonly string[]): Disposable => {
  if (!provider || typeof provider !== 'object') {
    throw new ExtensionApiError(`${kind} provider is not defined`)
  }
  if (typeof provider.id !== 'string' || provider.id.length === 0) {
    throw new ExtensionApiError(`${kind} provider is missing id`)
  }
  if (typeof provider.languageId !== 'string' || provider.languageId.length === 0) {
    throw new ExtensionApiError(`${kind} provider ${provider.id} is missing languageId`)
  }
  for (const methodName of requiredMethods) {
    if (typeof provider[methodName] !== 'function') {
      throw new ExtensionApiError(`${kind} provider ${provider.id} is missing ${methodName} function`)
    }
  }
  const kindProviders = (providers[kind] ||= [])
  if (kindProviders.some((registeredProvider) => registeredProvider.id === provider.id)) {
    throw new ExtensionApiError(`${kind} provider ${provider.id} is already registered`)
  }
  kindProviders.push(provider)
  ExtensionApiCommandRegistry.registerCommandMap(commandMap)
  return {
    dispose(): void {
      const index = kindProviders.indexOf(provider)
      if (index !== -1) {
        kindProviders.splice(index, 1)
      }
    },
  }
}

export const executeLanguageProvider = async (
  kind: string,
  methodName: string,
  textDocument: { readonly languageId: string },
  ...args: readonly unknown[]
): Promise<unknown> => {
  const provider = getProvider(kind, textDocument.languageId)
  if (!provider) {
    throw new ExtensionApiError(`No ${kind} provider found for ${textDocument.languageId}`)
  }
  const method = provider[methodName]
  if (typeof method !== 'function') {
    if (kind === 'rename' && methodName === 'prepareRename') {
      return undefined
    }
    throw new ExtensionApiError(`${kind} provider ${provider.id} is missing ${methodName} function`)
  }
  return (method as ProviderMethod)(textDocument, ...args)
}

export const executeSourceActionProvider = async (textDocument: { readonly languageId: string }, kind: string): Promise<unknown> => {
  const provider = getProvider('code action', textDocument.languageId)
  if (!provider) {
    throw new ExtensionApiError(`No code action provider found for ${textDocument.languageId}`)
  }
  const provideCodeActions = provider.provideCodeActions as ProviderMethod
  const actions = await provideCodeActions(textDocument)
  if (!Array.isArray(actions)) {
    throw new ExtensionApiError('invalid code action result: code actions must be of type array')
  }
  const action = actions.find((candidate) => candidate && typeof candidate === 'object' && candidate.kind === kind)
  if (!action || typeof action.execute !== 'function') {
    return []
  }
  return action.execute(textDocument)
}

export const executeOrganizeImportsProvider = (textDocument: { readonly languageId: string }): Promise<unknown> =>
  executeSourceActionProvider(textDocument, 'source.organizeImports')

export const registerBraceCompletionProvider = (provider: LanguageProvider): Disposable =>
  registerProvider('brace completion', provider, ['provideBraceCompletion'])
export const registerClosingTagProvider = (provider: LanguageProvider): Disposable => registerProvider('closing tag', provider, ['provideClosingTag'])
export const registerCodeActionsProvider = (provider: LanguageProvider): Disposable =>
  registerProvider('code action', provider, ['provideCodeActions'])
export const registerCommentProvider = (provider: LanguageProvider): Disposable => registerProvider('comment', provider, ['provideComment'])
export const registerDefinitionProvider = (provider: LanguageProvider): Disposable => registerProvider('definition', provider, ['provideDefinition'])
export const registerDocumentSymbolProvider = (provider: DocumentSymbolProvider): Disposable =>
  registerProvider('document symbol', provider, ['provideDocumentSymbols'])
export const registerDocumentHighlightProvider = (provider: DocumentHighlightProvider): Disposable =>
  registerProvider('document highlight', provider, ['provideDocumentHighlights'])
export const registerDocumentLinkProvider = (provider: DocumentLinkProvider): Disposable =>
  registerProvider('document link', provider, ['provideDocumentLinks'])
export const registerFoldingRangeProvider = (provider: FoldingRangeProvider): Disposable =>
  registerProvider('folding range', provider, ['provideFoldingRanges'])
export const registerLinkedEditingRangeProvider = (provider: LinkedEditingRangeProvider): Disposable =>
  registerProvider('linked editing range', provider, ['provideLinkedEditingRanges'])
export const registerImplementationProvider = (provider: LanguageProvider): Disposable =>
  registerProvider('implementation', provider, ['provideImplementations'])
export const registerFileReferenceProvider = (provider: LanguageProvider): Disposable =>
  registerProvider('file reference', provider, ['provideFileReferences'])
export const registerReferenceProvider = (provider: LanguageProvider): Disposable => registerProvider('reference', provider, ['provideReferences'])
export const registerRenameProvider = (provider: LanguageProvider): Disposable => registerProvider('rename', provider, ['provideRename'])
export const registerSelectionProvider = (provider: LanguageProvider): Disposable => registerProvider('selection', provider, ['provideSelections'])
export const registerTabCompletionProvider = (provider: LanguageProvider): Disposable =>
  registerProvider('tab completion', provider, ['provideTabCompletion'])
export const registerTypeDefinitionProvider = (provider: LanguageProvider): Disposable =>
  registerProvider('type definition', provider, ['provideTypeDefinition'])

const commandMap = {
  'ExtensionApi.executeLanguageProvider': executeLanguageProvider,
  'ExtensionApi.executeOrganizeImportsProvider': executeOrganizeImportsProvider,
  'ExtensionApi.executeSourceActionProvider': executeSourceActionProvider,
}

export const resetLanguageProviderRegistry = (): void => {
  for (const kind of Object.keys(providers)) {
    delete providers[kind]
  }
}
