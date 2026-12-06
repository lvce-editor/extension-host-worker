export const DiagnosticTag = {
  Deprecated: 2,
  Unnecessary: 1,
} as const

export interface DiagnosticAction {
  /**
  Arguments passed to the command.
  */
  readonly args?: readonly unknown[]
  /**
  Id of a command registered with registerCommand and listed in the manifest's commands.
  */
  readonly command: string
  /**
  Button label shown in the problems view.
  */
  readonly label: string
}

export interface Diagnostic {
  /**
  Actions shown as buttons for this diagnostic in the problems view.
  */
  readonly actions?: readonly DiagnosticAction[]
  readonly code?: number | string
  readonly columnIndex: number
  readonly endColumnIndex: number
  readonly endRowIndex: number
  readonly message: string
  readonly rowIndex: number
  readonly source?: string
  readonly tags?: readonly number[]
  readonly type: string
  readonly uri?: string
}
