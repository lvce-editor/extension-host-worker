export interface RegisteredSourceControlProvider {
  readonly acceptInput?: (value: string) => unknown | Promise<unknown>
  readonly add?: (path: string) => unknown | Promise<unknown>
  readonly discard?: (path: string) => unknown | Promise<unknown>
  readonly generateCommitMessage?: () => unknown | Promise<unknown>
  readonly getBadgeCount?: () => number | Promise<number>
  readonly getChangedFiles: () => readonly unknown[] | Promise<readonly unknown[]>
  readonly getCurrentBranch?: (cwd: string) => string | Promise<string>
  readonly getDefaultCommitMessage?: (cwd: string) => string | Promise<string>
  readonly getFeatures?: () => unknown | Promise<unknown>
  readonly getFileBefore?: (uri: string, ref?: string) => unknown | Promise<unknown>
  readonly getFileBeforeUri?: (uri: string) => string | Promise<string>
  readonly getFileDecorations?: (uris: readonly string[]) => unknown | Promise<unknown>
  readonly getGroups?: (cwd: string) => unknown | Promise<unknown>
  readonly getProgress?: () => boolean | Promise<boolean>
  readonly id: string
  readonly isActive?: (scheme: string, root: string) => boolean | Promise<boolean>
}
