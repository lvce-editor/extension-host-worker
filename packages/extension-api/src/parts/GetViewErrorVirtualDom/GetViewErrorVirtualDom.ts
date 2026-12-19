import { AriaRoles, mergeClassNames, text, VirtualDomElements, type VirtualDomNode } from '@lvce-editor/virtual-dom-worker'
import type { ViewError } from '../ViewError/ViewError.ts'
import { ExtensionApiError } from '../ExtensionApiError/ExtensionApiError.ts'

// Matches the error ui of text editors, including its stylesheet class names.
const textEditorErrorNode: VirtualDomNode = {
  childCount: 2,
  className: mergeClassNames('Viewlet', 'TextEditorError'),
  role: AriaRoles.Alert,
  type: VirtualDomElements.Div,
}

const textEditorErrorIconNode: VirtualDomNode = {
  childCount: 0,
  className: mergeClassNames('EditorTextIcon', 'EditorTextIconError', 'MaskIcon', 'MaskIconError'),
  type: VirtualDomElements.Div,
}

const textEditorErrorMessageNode: VirtualDomNode = {
  childCount: 1,
  className: 'TextEditorErrorMessage',
  type: VirtualDomElements.Div,
}

export const isViewError = (value: unknown): value is { readonly type: 'error' } => {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value) && (value as { readonly type?: unknown }).type === 'error'
}

const getErrorMessage = (viewId: string, error: ViewError): string => {
  if (error.subType === 'file-not-found') {
    if (typeof error.uri !== 'string') {
      throw new ExtensionApiError(`view ${viewId} file-not-found error is missing uri`)
    }
    return `File not found: '${error.uri}'`
  }
  throw new ExtensionApiError(`view ${viewId} render error has unsupported subType ${String((error as { readonly subType?: unknown }).subType)}`)
}

export const getViewErrorVirtualDom = (viewId: string, error: ViewError): readonly VirtualDomNode[] => {
  const message = getErrorMessage(viewId, error)
  return [textEditorErrorNode, textEditorErrorIconNode, textEditorErrorMessageNode, text(message)]
}
