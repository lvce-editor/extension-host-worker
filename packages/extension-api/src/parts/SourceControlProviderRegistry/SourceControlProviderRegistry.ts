import type { Disposable } from '../Disposable/Disposable.ts'
import type { RegisteredSourceControlProvider } from '../RegisteredSourceControlProvider/RegisteredSourceControlProvider.ts'
import type { SourceControlProvider } from '../SourceControlProvider/SourceControlProvider.ts'
import type { SourceControlProviderRegistrySnapshot } from '../SourceControlProviderRegistrySnapshot/SourceControlProviderRegistrySnapshot.ts'
import * as ExtensionApiCommandRegistry from '../ExtensionApiCommandRegistry/ExtensionApiCommandRegistry.ts'
import { ExtensionApiError } from '../ExtensionApiError/ExtensionApiError.ts'

const providers: Record<string, RegisteredSourceControlProvider> = Object.create(null)

const optionalMethods = [
  'acceptInput',
  'add',
  'discard',
  'generateCommitMessage',
  'getDefaultCommitMessage',
  'getBadgeCount',
  'getCurrentBranch',
  'getFeatures',
  'getFileBefore',
  'getFileBeforeUri',
  'getFileDecorations',
  'getGroups',
  'getProgress',
  'isActive',
]

const assertOptionalProviderMethod = (provider: Record<string, unknown>, providerId: string, methodName: string): void => {
  if (provider[methodName] !== undefined && typeof provider[methodName] !== 'function') {
    throw new ExtensionApiError(`source control provider ${providerId} has invalid ${methodName} function`)
  }
}

const assertSourceControlProvider = (provider: SourceControlProvider): void => {
  if (!provider) {
    throw new ExtensionApiError('source control provider is not defined')
  }
  const providerRecord = provider as unknown as Record<string, unknown>
  const { id } = providerRecord
  if (typeof id !== 'string' || id.length === 0) {
    throw new ExtensionApiError('source control provider is missing id')
  }
  if (typeof providerRecord.getChangedFiles !== 'function') {
    throw new ExtensionApiError(`source control provider ${id} is missing getChangedFiles function`)
  }
  for (const methodName of optionalMethods) {
    assertOptionalProviderMethod(providerRecord, id, methodName)
  }
  if (id in providers) {
    throw new ExtensionApiError(`source control provider ${id} is already registered`)
  }
}

const getProvider = (id: string): RegisteredSourceControlProvider => {
  const provider = providers[id]
  if (!provider) {
    throw new ExtensionApiError(`source control provider ${id} not found`)
  }
  return provider
}

const mapSourceControlProvider = (provider: SourceControlProvider): RegisteredSourceControlProvider => {
  type MutableRegisteredSourceControlProvider = {
    -readonly [K in keyof RegisteredSourceControlProvider]: RegisteredSourceControlProvider[K]
  }
  const registeredProvider: MutableRegisteredSourceControlProvider = {
    getChangedFiles: () => provider.getChangedFiles(),
    id: provider.id,
  }
  if (provider.acceptInput) {
    registeredProvider.acceptInput = (value) => provider.acceptInput!(value)
  }
  if (provider.add) {
    registeredProvider.add = (path) => provider.add!(path)
  }
  if (provider.discard) {
    registeredProvider.discard = (path) => provider.discard!(path)
  }
  if (provider.generateCommitMessage) {
    registeredProvider.generateCommitMessage = () => provider.generateCommitMessage!()
  }
  if (provider.getDefaultCommitMessage) {
    registeredProvider.getDefaultCommitMessage = (cwd) => provider.getDefaultCommitMessage!(cwd)
  }
  if (provider.getBadgeCount) {
    registeredProvider.getBadgeCount = () => provider.getBadgeCount!()
  }
  if (provider.getCurrentBranch) {
    registeredProvider.getCurrentBranch = (cwd) => provider.getCurrentBranch!(cwd)
  }
  if (provider.getFeatures) {
    registeredProvider.getFeatures = () => provider.getFeatures!()
  }
  if (provider.getFileBefore) {
    registeredProvider.getFileBefore = (uri, ref) => provider.getFileBefore!(uri, ref)
  }
  if (provider.getFileBeforeUri) {
    registeredProvider.getFileBeforeUri = (uri) => provider.getFileBeforeUri!(uri)
  }
  if (provider.getFileDecorations) {
    registeredProvider.getFileDecorations = (uris) => provider.getFileDecorations!(uris)
  }
  if (provider.getGroups) {
    registeredProvider.getGroups = (cwd) => provider.getGroups!(cwd)
  }
  if (provider.getProgress) {
    registeredProvider.getProgress = () => provider.getProgress!()
  }
  if (provider.isActive) {
    registeredProvider.isActive = (scheme, root) => provider.isActive!(scheme, root)
  }
  return registeredProvider
}

export const registerSourceControlProvider = (provider: SourceControlProvider): Disposable => {
  assertSourceControlProvider(provider)
  providers[provider.id] = mapSourceControlProvider(provider)
  ExtensionApiCommandRegistry.registerCommandMap(commandMap)
  return {
    dispose(): void {
      delete providers[provider.id]
    },
  }
}

export const executeSourceControlAcceptInput = async (id: string, value: string): Promise<unknown> => {
  return getProvider(id).acceptInput?.(value)
}

export const executeSourceControlAdd = async (id: string, path: string): Promise<unknown> => {
  return getProvider(id).add?.(path)
}

export const executeSourceControlDiscard = async (id: string, path: string): Promise<unknown> => {
  return getProvider(id).discard?.(path)
}

export const executeSourceControlGenerateCommitMessage = async (id: string): Promise<unknown> => {
  return getProvider(id).generateCommitMessage?.()
}

export const executeSourceControlGetDefaultCommitMessage = async (id: string, cwd: string): Promise<string | undefined> => {
  return getProvider(id).getDefaultCommitMessage?.(cwd)
}

export const executeSourceControlGetChangedFiles = async (id: string): Promise<readonly unknown[]> => {
  return getProvider(id).getChangedFiles()
}

export const executeSourceControlGetCurrentBranch = async (id: string, cwd: string): Promise<string | undefined> => {
  return getProvider(id).getCurrentBranch?.(cwd)
}

export const executeSourceControlGetBadgeCount = async (id: string): Promise<number> => {
  const provider = getProvider(id)
  if (provider.getBadgeCount) {
    return provider.getBadgeCount()
  }
  const files = await provider.getChangedFiles()
  return files.length
}

export const executeSourceControlGetFeatures = async (id: string): Promise<unknown> => {
  return getProvider(id).getFeatures?.() ?? {}
}

// The optional ref selects the version, for example 'INDEX' for the staged version of a file.
// Without a ref, providers return the HEAD version.
export const executeSourceControlGetFileBefore = async (id: string, uri: string, ref?: string): Promise<unknown> => {
  return getProvider(id).getFileBefore?.(uri, ref)
}

export const executeSourceControlGetFileBeforeUri = async (id: string, uri: string): Promise<string> => {
  const provider = getProvider(id)
  if (provider.getFileBeforeUri) {
    return provider.getFileBeforeUri(uri)
  }
  const content = await provider.getFileBefore?.(uri)
  if (content === undefined) {
    return 'data://'
  }
  if (typeof content !== 'string') {
    throw new ExtensionApiError(`source control provider ${id} returned an invalid getFileBefore result`)
  }
  return `data://${content}`
}

export const executeSourceControlGetFileDecorations = async (id: string, uris: readonly string[]): Promise<unknown> => {
  return getProvider(id).getFileDecorations?.(uris) ?? []
}

export const executeSourceControlGetGroups = async (id: string, cwd: string): Promise<unknown> => {
  const provider = getProvider(id)
  if (provider.getGroups) {
    return provider.getGroups(cwd)
  }
  return [
    {
      id: 'changes',
      items: await provider.getChangedFiles(),
      label: 'Changes',
    },
  ]
}

export const executeSourceControlGetProgress = async (id: string): Promise<boolean> => {
  return Boolean(await getProvider(id).getProgress?.())
}

export const executeSourceControlIsActive = async (id: string, scheme: string, root: string): Promise<boolean> => {
  return Boolean(await getProvider(id).isActive?.(scheme, root))
}

export const getSourceControlProviderRegistrySnapshot = (): SourceControlProviderRegistrySnapshot => {
  return {
    providers: Object.values(providers).map((provider) => ({
      id: provider.id,
    })),
  }
}

const commandMap = {
  'ExtensionApi.executeSourceControlAcceptInput': executeSourceControlAcceptInput,
  'ExtensionApi.executeSourceControlAdd': executeSourceControlAdd,
  'ExtensionApi.executeSourceControlDiscard': executeSourceControlDiscard,
  'ExtensionApi.executeSourceControlGenerateCommitMessage': executeSourceControlGenerateCommitMessage,
  'ExtensionApi.executeSourceControlGetBadgeCount': executeSourceControlGetBadgeCount,
  'ExtensionApi.executeSourceControlGetChangedFiles': executeSourceControlGetChangedFiles,
  'ExtensionApi.executeSourceControlGetCurrentBranch': executeSourceControlGetCurrentBranch,
  'ExtensionApi.executeSourceControlGetDefaultCommitMessage': executeSourceControlGetDefaultCommitMessage,
  'ExtensionApi.executeSourceControlGetFeatures': executeSourceControlGetFeatures,
  'ExtensionApi.executeSourceControlGetFileBefore': executeSourceControlGetFileBefore,
  'ExtensionApi.executeSourceControlGetFileBeforeUri': executeSourceControlGetFileBeforeUri,
  'ExtensionApi.executeSourceControlGetFileDecorations': executeSourceControlGetFileDecorations,
  'ExtensionApi.executeSourceControlGetGroups': executeSourceControlGetGroups,
  'ExtensionApi.executeSourceControlGetProgress': executeSourceControlGetProgress,
  'ExtensionApi.executeSourceControlIsActive': executeSourceControlIsActive,
  'ExtensionApi.getSourceControlProviderRegistrySnapshot': getSourceControlProviderRegistrySnapshot,
}

export const resetSourceControlProviderRegistry = (): void => {
  for (const id of Object.keys(providers)) {
    delete providers[id]
  }
}
