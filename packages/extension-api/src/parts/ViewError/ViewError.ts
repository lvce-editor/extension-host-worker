/**
A standard error that a view can return from `render` instead of virtual dom.
The editor turns it into the same error ui that is used for text editors, so
views don't need to implement their own error ui.
*/
export interface ViewFileNotFoundError {
  readonly subType: 'file-not-found'
  readonly type: 'error'
  readonly uri: string
}

export type ViewError = ViewFileNotFoundError
