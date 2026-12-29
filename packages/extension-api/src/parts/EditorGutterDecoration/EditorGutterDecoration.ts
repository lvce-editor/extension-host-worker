export type EditorGutterDecorationType = 'added' | 'deleted' | 'modified'

export interface EditorGutterMarkerDecoration {
  readonly rowIndex: number
  readonly type: EditorGutterDecorationType
}

/**
A clickable button rendered in the gutter of a row. Clicking it executes the command with the given id
and arguments. Arguments must be serializable.
*/
export interface EditorGutterCommandDecoration {
  readonly args?: readonly unknown[]
  readonly commandId: string
  readonly label: string
  readonly rowIndex: number
  readonly type: 'command'
}

export type EditorGutterDecoration = EditorGutterMarkerDecoration | EditorGutterCommandDecoration
