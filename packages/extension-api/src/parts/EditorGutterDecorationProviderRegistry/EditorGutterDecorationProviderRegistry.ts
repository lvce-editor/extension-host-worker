import type { Disposable } from '../Disposable/Disposable.ts'
import type {
  EditorGutterCommandDecoration,
  EditorGutterDecoration,
  EditorGutterDecorationType,
  EditorGutterMarkerDecoration,
} from '../EditorGutterDecoration/EditorGutterDecoration.ts'
import type { EditorGutterDecorationProvider } from '../EditorGutterDecorationProvider/EditorGutterDecorationProvider.ts'
import type { EditorGutterDecorationTextDocument } from '../EditorGutterDecorationTextDocument/EditorGutterDecorationTextDocument.ts'
import type { RegisteredEditorGutterDecorationProvider } from '../RegisteredEditorGutterDecorationProvider/RegisteredEditorGutterDecorationProvider.ts'
import * as ExtensionApiCommandRegistry from '../ExtensionApiCommandRegistry/ExtensionApiCommandRegistry.ts'
import { ExtensionApiError } from '../ExtensionApiError/ExtensionApiError.ts'
import { createProviderRegistry } from '../ProviderRegistry/ProviderRegistry.ts'

const validTypes: ReadonlySet<EditorGutterDecorationType> = new Set(['added', 'deleted', 'modified'])

const validateCommandDecoration = (decoration: { readonly [key: string]: unknown }, rowIndex: number): EditorGutterCommandDecoration => {
  const { args, commandId, label } = decoration
  if (typeof label !== 'string' || label === '') {
    throw new ExtensionApiError('invalid editor gutter decoration result: command decoration label must be a non-empty string')
  }
  if (typeof commandId !== 'string' || commandId === '') {
    throw new ExtensionApiError('invalid editor gutter decoration result: command decoration commandId must be a non-empty string')
  }
  if (args !== undefined && !Array.isArray(args)) {
    throw new ExtensionApiError('invalid editor gutter decoration result: command decoration args must be an array')
  }
  return args === undefined
    ? { commandId, label, rowIndex, type: 'command' }
    : { args: args as readonly unknown[], commandId, label, rowIndex, type: 'command' }
}

const validateEditorGutterDecoration = (decoration: unknown): EditorGutterDecoration => {
  if (!decoration || typeof decoration !== 'object' || Array.isArray(decoration)) {
    throw new ExtensionApiError('invalid editor gutter decoration result: decoration must be an object')
  }
  const { rowIndex, type } = decoration as { readonly rowIndex?: unknown; readonly type?: unknown }
  if (!Number.isSafeInteger(rowIndex) || (rowIndex as number) < 0) {
    throw new ExtensionApiError('invalid editor gutter decoration result: decoration rowIndex must be a non-negative integer')
  }
  if (type === 'command') {
    return validateCommandDecoration(decoration as { readonly [key: string]: unknown }, rowIndex as number)
  }
  if (typeof type !== 'string' || !validTypes.has(type as EditorGutterDecorationType)) {
    throw new ExtensionApiError('invalid editor gutter decoration result: decoration type must be added, deleted, modified, or command')
  }
  const marker: EditorGutterMarkerDecoration = { rowIndex: rowIndex as number, type: type as EditorGutterDecorationType }
  return marker
}

const validateEditorGutterDecorations = (decorations: unknown): readonly EditorGutterDecoration[] => {
  if (!Array.isArray(decorations)) {
    throw new ExtensionApiError('invalid editor gutter decoration result: decorations must be an array')
  }
  return decorations.map(validateEditorGutterDecoration)
}

const registry = createProviderRegistry<EditorGutterDecorationProvider, RegisteredEditorGutterDecorationProvider>({
  mapProvider(provider) {
    return {
      id: provider.id,
      provideEditorGutterDecorations(textDocument) {
        return provider.provideEditorGutterDecorations(textDocument)
      },
    }
  },
  providerName: 'editor gutter decoration provider',
  requiredMethods: ['provideEditorGutterDecorations'],
})

export const registerEditorGutterDecorationProvider = (provider: EditorGutterDecorationProvider): Disposable => {
  const registeredProvider = registry.registerProvider(provider)
  ExtensionApiCommandRegistry.registerCommandMap(commandMap)
  return {
    dispose(): void {
      registry.deleteProvider(registeredProvider.id)
    },
  }
}

export const executeEditorGutterDecorationProvider = async (
  textDocument: EditorGutterDecorationTextDocument,
): Promise<readonly EditorGutterDecoration[]> => {
  const results = await Promise.all(registry.getProviders().map(async (provider) => provider.provideEditorGutterDecorations(textDocument)))
  return results.flatMap(validateEditorGutterDecorations)
}

const commandMap = {
  'ExtensionApi.executeEditorGutterDecorationProvider': executeEditorGutterDecorationProvider,
}

export const resetEditorGutterDecorationProviderRegistry = registry.reset
