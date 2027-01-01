export { activate } from './parts/Activation/Activation.ts'
export { VirtualDomElements } from '@lvce-editor/virtual-dom-worker'
export { getColorThemeNames } from './parts/ColorTheme/ColorTheme.ts'
export { getJsonValidations, type JsonValidation } from './parts/JsonValidation/JsonValidation.ts'
export { markdownToVirtualDom } from './parts/Markdown/Markdown.ts'
export { getAccessToken, type GetAccessTokenOptions } from './parts/Authentication/Authentication.ts'
export {
  executeAuthenticationProviderCreateSession,
  executeAuthenticationProviderGetSessions,
  executeAuthenticationProviderRemoveSession,
  getAuthenticationProviderRegistrySnapshot,
  registerAuthenticationProvider,
  resetAuthenticationProviderRegistry,
} from './parts/AuthenticationProviderRegistry/AuthenticationProviderRegistry.ts'
export type { AuthenticationAccount, AuthenticationProvider, AuthenticationSession } from './parts/AuthenticationProvider/AuthenticationProvider.ts'
export type { AuthenticationProviderRegistrySnapshot } from './parts/AuthenticationProviderRegistrySnapshot/AuthenticationProviderRegistrySnapshot.ts'
export { createElectronWebContentsView } from './parts/ElectronWebContentsView/ElectronWebContentsView.ts'
export { writeClipboardText } from './parts/Clipboard/Clipboard.ts'
export { executeCommand } from './parts/ExecuteCommand/ExecuteCommand.ts'
export { showDialog } from './parts/Dialog/Dialog.ts'
export type { ShowDialogOptions } from './parts/ShowDialogOptions/ShowDialogOptions.ts'
export { openColorPicker, showFileQuickPick, showQuickInput, showQuickPick } from './parts/QuickPick/QuickPick.ts'
export {
  getConfigurationDefinitions,
  getPreference,
  openSettings,
  setPreference,
  setSettingsSearchValue,
  type ConfigurationDefinition,
} from './parts/Preferences/Preferences.ts'
export { deleteSecret, getSecret, storeSecret } from './parts/SecretStorage/SecretStorage.ts'
export { registerCommand, registerCommands } from './parts/CommandRegistry/CommandRegistry.ts'
export { registerDebugProvider, resetDebugProviderRegistry } from './parts/Debug/Debug.ts'
export {
  formatDocument,
  getActiveEditor,
  getDiagnostics,
  getEditorSelections,
  setEditorSelections,
  showCompletions,
  type ActiveEditor,
  type EditorSelection,
} from './parts/Editor/Editor.ts'
export {
  executeEditorGutterDecorationProvider,
  refreshEditorGutterDecorations,
  registerEditorGutterDecorationProvider,
  resetEditorGutterDecorationProviderRegistry,
  type EditorGutterCommandDecoration,
  type EditorGutterDecoration,
  type EditorGutterDecorationProvider,
  type EditorGutterDecorationTextDocument,
  type EditorGutterDecorationType,
  type EditorGutterMarkerDecoration,
} from './parts/EditorGutterDecorationApi/EditorGutterDecorationApi.ts'
export {
  executeEditorLineDecorationProvider,
  registerEditorLineDecorationProvider,
  resetEditorLineDecorationProviderRegistry,
  type EditorLineDecoration,
  type EditorLineDecorationProvider,
  type EditorLineDecorationTextDocument,
} from './parts/EditorLineDecorationApi/EditorLineDecorationApi.ts'
export {
  executeCompletionProvider,
  executeResolveCompletionItemProvider,
  getCompletionProviderRegistrySnapshot,
  registerCompletionProvider,
  resetCompletionProviderRegistry,
} from './parts/Completion/Completion.ts'
export {
  executeDiagnosticProvider,
  getDiagnosticProviderRegistrySnapshot,
  registerDiagnosticProvider,
  resetDiagnosticProviderRegistry,
} from './parts/Diagnostic/Diagnostic.ts'
export {
  executeFormattingProvider,
  getFormattingProviderRegistrySnapshot,
  registerFormattingProvider,
  resetFormattingProviderRegistry,
} from './parts/Formatting/Formatting.ts'
export {
  exists,
  getFileHash,
  getFileHashes,
  mkdir,
  readAsObjectUrl,
  readDirWithFileTypes,
  readFile,
  readFileAsBlob,
  remove,
  stat,
  writeFile,
  type ReadAsObjectUrlResult,
} from './parts/FileSystem/FileSystem.ts'
export { registerFileRenameProvider, resetFileRenameProviderRegistry } from './parts/FileRenameProvider/FileRenameProvider.ts'
export type {
  FileRename,
  FileRenameEdit,
  FileRenameProvider,
  FileRenameTextDocument,
  FileRenameTextEdit,
} from './parts/FileRenameProvider/FileRenameProvider.ts'
export { registerFileChangeHandler, type FileChangeHandler, type FileChanges } from './parts/FileChangeHandler/FileChangeHandler.ts'
export {
  executeFileSystemProviderGetOpenExternalPath,
  executeFileSystemProviderIsReadonly,
  executeFileSystemProviderMkdir,
  executeFileSystemProviderReadDirWithFileTypes,
  executeFileSystemProviderReadFile,
  executeFileSystemProviderRemove,
  executeFileSystemProviderRename,
  executeFileSystemProviderWriteFile,
  getFileSystemProviderRegistrySnapshot,
  registerFileSystemProvider,
  resetFileSystemProviderRegistry,
} from './parts/FileSystemProviderRegistry/FileSystemProviderRegistry.ts'
export {
  closeUri,
  confirm,
  getRecentlyOpenedWorkspaceUris,
  getWorkspaceFolder,
  getWorkspaceUri,
  handleWorkspaceRefresh,
  openUri,
  openUrisInThreeColumns,
  setWorkspaceUri,
  showErrorMessage,
  showNotification,
  type ConfirmOptions,
  type NotificationType,
  type ShowErrorMessageOptions,
} from './parts/Host/Host.ts'
export { preparePrettyError } from './parts/PrettyError/PrettyError.ts'
export { executeHoverProvider, getHoverProviderRegistrySnapshot, registerHoverProvider, resetHoverProviderRegistry } from './parts/Hover/Hover.ts'
export {
  executeSignatureHelpProvider,
  getSignatureHelpProviderRegistrySnapshot,
  registerSignatureHelpProvider,
  resetSignatureHelpProviderRegistry,
} from './parts/SignatureHelp/SignatureHelp.ts'
export { getPlatform, getUserDataDir, type Platform } from './parts/Platform/Platform.ts'
export { focusNextTab, focusPreviousTab } from './parts/MainArea/MainArea.ts'
export { openProcessExplorer } from './parts/ProcessExplorer/ProcessExplorer.ts'
export {
  openDebugConsole,
  openOutputView,
  openProblemsView,
  type OpenDebugConsoleOptions,
  type OpenOutputViewOptions,
  type OpenProblemsViewOptions,
} from './parts/Panel/Panel.ts'
export { getLanguageServerRegistrySnapshot, registerLanguageServer, resetLanguageServerRegistry } from './parts/LanguageServer/LanguageServer.ts'
export {
  registerBraceCompletionProvider,
  registerClosingTagProvider,
  registerCodeActionsProvider,
  registerCommentProvider,
  registerDefinitionProvider,
  registerDocumentHighlightProvider,
  registerDocumentLinkProvider,
  registerDocumentSymbolProvider,
  registerFoldingRangeProvider,
  registerImplementationProvider,
  registerLinkedEditingRangeProvider,
  registerFileReferenceProvider,
  registerReferenceProvider,
  registerRenameProvider,
  registerSelectionProvider,
  registerTabCompletionProvider,
  registerTypeDefinitionProvider,
  resetLanguageProviderRegistry,
} from './parts/LanguageProvider/LanguageProvider.ts'
export type {
  DocumentHighlight,
  DocumentHighlightProvider,
  DocumentLink,
  DocumentLinkProvider,
  DocumentSymbol,
  DocumentSymbolProvider,
  DocumentSymbolTextDocument,
  FoldingRange,
  FoldingRangeProvider,
  LanguageProvider,
  LanguageProviderTextDocument,
  LinkedEditingRange,
  LinkedEditingRangeProvider,
  LinkedEditingRanges,
} from './parts/LanguageProvider/LanguageProvider.ts'
export {
  executeSourceControlAcceptInput,
  executeSourceControlAdd,
  executeSourceControlDiscard,
  executeSourceControlGenerateCommitMessage,
  executeSourceControlGetBadgeCount,
  executeSourceControlGetChangedFiles,
  executeSourceControlGetCurrentBranch,
  executeSourceControlGetFeatures,
  executeSourceControlGetFileBefore,
  executeSourceControlGetFileBeforeUri,
  executeSourceControlGetFileDecorations,
  executeSourceControlGetGroups,
  executeSourceControlGetProgress,
  executeSourceControlIsActive,
  registerSourceControlProvider,
  resetSourceControlProviderRegistry,
} from './parts/SourceControl/SourceControl.ts'
export {
  createViewInstance,
  dispatchViewEvent,
  disposeViewInstance,
  executeViewProvider,
  getViewInstanceState,
  getViewRegistrySnapshot,
  renderViewInstance,
  registerView,
  resetViewRegistry,
  saveViewInstanceState,
  setViewInstanceState,
  setViewInstanceActive,
} from './parts/ViewRegistry/ViewRegistry.ts'
export * as ViewletStates from './parts/PublicViewletStates/PublicViewletStates.ts'
export {
  createOutputChannel,
  getOutputChannelLogs,
  getOutputChannelRegistrySnapshot,
  resetOutputChannelRegistry,
} from './parts/OutputChannel/OutputChannel.ts'
export {
  getStatusBarItemProviderRegistrySnapshot,
  registerStatusBarItemProvider,
  resetStatusBarItemProviderRegistry,
} from './parts/StatusBar/StatusBar.ts'
export type {
  RegisteredView,
  InstanceView,
  StatefulView,
  View,
  ViewAction,
  ViewCommand,
  ViewContext,
  ViewWorkbenchLayout,
  ViewEvent,
  ViewKind,
  ViewPreferredLocation,
  MenuEntry,
  ViewRegistrySnapshot,
  ViewRenderOutput,
  ViewRenderResult,
  ViewScrollPosition,
  ViewSelection,
  VirtualDomViewInstance,
} from './parts/View/View.ts'
export type { ViewError, ViewFileNotFoundError } from './parts/ViewError/ViewError.ts'
export { handleExtensionManagementMessagePort } from './parts/HandleExtensionManagementMessagePort/HandleExtensionManagementMessagePort.ts'
export { createNodeRpc, createRpc } from './parts/Rpc/Rpc.ts'
export type { Command } from './parts/Command/Command.ts'
export type { CommandCallback } from './parts/CommandCallback/CommandCallback.ts'
export type { CommandRegistrySnapshot } from './parts/CommandRegistrySnapshot/CommandRegistrySnapshot.ts'
export type {
  CompletionItem,
  CompletionProvider,
  CompletionProviderRegistrySnapshot,
  RegisteredCompletionProvider,
} from './parts/Completion/Completion.ts'
export { DiagnosticTag } from './parts/Diagnostic/Diagnostic.ts'
export type {
  Diagnostic,
  DiagnosticAction,
  DiagnosticProvider,
  DiagnosticProviderRegistrySnapshot,
  RegisteredDiagnosticProvider,
} from './parts/Diagnostic/Diagnostic.ts'
export type { DebugEmitter, DebugProvider } from './parts/Debug/Debug.ts'
export type { Disposable } from './parts/Disposable/Disposable.ts'
export type {
  CreateElectronWebContentsViewOptions,
  ElectronWebContentsView,
  ElectronWebContentsViewStats,
} from './parts/ElectronWebContentsView/ElectronWebContentsView.ts'
export type {
  FormattingEdit,
  FormattingProvider,
  FormattingProviderRegistrySnapshot,
  RegisteredFormattingProvider,
} from './parts/Formatting/Formatting.ts'
export type { FileSystemDirent } from './parts/FileSystem/FileSystem.ts'
export type { FileSystemProvider } from './parts/FileSystemProvider/FileSystemProvider.ts'
export type { FileSystemProviderRegistrySnapshot } from './parts/FileSystemProviderRegistrySnapshot/FileSystemProviderRegistrySnapshot.ts'
export type { RegisteredFileSystemProvider } from './parts/RegisteredFileSystemProvider/RegisteredFileSystemProvider.ts'
export type { ShowQuickInputOptions } from './parts/ShowQuickInputOptions/ShowQuickInputOptions.ts'
export type { HandleExtensionManagementMessagePortOptions } from './parts/HandleExtensionManagementMessagePort/HandleExtensionManagementMessagePort.ts'
export type { HoverProvider, HoverProviderRegistrySnapshot, HoverResult, RegisteredHoverProvider } from './parts/Hover/Hover.ts'
export type {
  RegisteredSignatureHelpProvider,
  SignatureHelpParameter,
  SignatureHelpProvider,
  SignatureHelpProviderRegistrySnapshot,
  SignatureHelpResult,
  SignatureHelpSignature,
} from './parts/SignatureHelp/SignatureHelp.ts'
export type { LanguageServerOptions, LanguageServerRegistrySnapshot } from './parts/LanguageServer/LanguageServer.ts'
export type { OutputChannel } from './parts/OutputChannelHandle/OutputChannelHandle.ts'
export type { OutputChannelRegistrySnapshot } from './parts/OutputChannelRegistrySnapshot/OutputChannelRegistrySnapshot.ts'
export type { RegisteredOutputChannel } from './parts/RegisteredOutputChannel/RegisteredOutputChannel.ts'
export type { QuickPickItem } from './parts/QuickPickItem/QuickPickItem.ts'
export type { CreateNodeRpcOptions, CreateRpcOptions } from './parts/Rpc/Rpc.ts'
export type {
  RegisteredSourceControlProvider,
  SourceControlProvider,
  SourceControlProviderRegistrySnapshot,
} from './parts/SourceControl/SourceControl.ts'
export type { ShowQuickPickOptions } from './parts/ShowQuickPickOptions/ShowQuickPickOptions.ts'
export type {
  StatusBarItem,
  StatusBarItemContextMenuItem,
  StatusBarItemProvider,
  StatusBarItemProviderHandle,
  StatusBarItemProviderRegistrySnapshot,
} from './parts/StatusBar/StatusBar.ts'
export { setRemoteDescription, startWebRtcAudioStream, stopWebRtcAudioStream, readMicLevels } from './parts/WebRtc/WebRtc.ts'
export type {
  MicLevelsResult,
  ReadMicLevelOptions,
  SetRemoteDescriptionOptions,
  StartWebRpcAudioStreamOptions,
  WebRtcAudioConstraints,
} from './parts/WebRtc/WebRtc.ts'

export { registerPortProvider } from './parts/PortProviderRegistry/PortProviderRegistry.ts'
export type { PortProvider } from './parts/PortProvider/PortProvider.ts'
export type { ForwardedPort } from './parts/ForwardedPort/ForwardedPort.ts'
export { getCacheFileHandle } from './parts/Cache/Cache.ts'
export { getCacheStorageItem, removeCacheStorageItem, setCacheStorageItem } from './parts/CacheStorage/CacheStorage.ts'
export type { CacheStorageItem, CacheStorageWriteResult } from './parts/CacheStorage/CacheStorage.ts'
export { path } from './parts/Path/Path.ts'
export {
  getWorkspaceProgressData,
  registerWorkspaceProgressProvider,
  resetWorkspaceProgressProviderRegistry,
} from './parts/WorkspaceProgress/WorkspaceProgress.ts'
export type {
  WorkspaceProgressData,
  WorkspaceProgressStatus,
  WorkspaceProgressProvider,
  WorkspaceProgressProviderHandle,
} from './parts/WorkspaceProgress/WorkspaceProgress.ts'

export {
  createFileSystemWatcher,
  type FileSystemWatcher,
  type FileSystemWatchOptions,
  type FileSystemWatchEvent,
  type FileSystemWatchHandler,
} from './parts/FileSystemWatcher/FileSystemWatcher.ts'

export {
  registerEditorTextDecorationProvider,
  executeEditorTextDecorationProvider,
  refreshEditorTextDecorations,
  resetEditorTextDecorationProviderRegistry,
  type EditorTextDecoration,
  type EditorTextDecorationRange,
  type EditorTextDecorationProvider,
  type EditorTextDecorationTextDocument,
} from './parts/EditorTextDecorationApi/EditorTextDecorationApi.ts'
export { registerEditorKeymap } from './parts/EditorKeymap/EditorKeymap.ts'
export type { EditorKeyBinding, EditorKeymap, EditorKeymapHandle, EditorKeymapMode } from './parts/EditorKeymap/EditorKeymap.ts'
export { runInTerminal } from './parts/RunInTerminal/RunInTerminal.ts'
export type { TerminalExecution } from './parts/TerminalExecution/TerminalExecution.ts'
export {
  registerExplorerContextMenuProvider,
  getExplorerContextMenuEntries,
  resetExplorerContextMenuProviders,
} from './parts/ExplorerContextMenu/ExplorerContextMenu.ts'
export type { ExplorerContext } from './parts/ExplorerContext/ExplorerContext.ts'
export type { ExplorerContextMenuEntry } from './parts/ExplorerContextMenuEntry/ExplorerContextMenuEntry.ts'
export type { ExplorerContextMenuProvider } from './parts/ExplorerContextMenuProvider/ExplorerContextMenuProvider.ts'
