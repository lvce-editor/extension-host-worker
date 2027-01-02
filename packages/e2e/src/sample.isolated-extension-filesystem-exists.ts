import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.isolated-extension-filesystem-exists'

// Skip reason: Requires the integrated isolated extension host and the matching fixture contribution.
export const skip = true

export const test: Test = async ({ Command, Extension }) => {
  const uri = import.meta.resolve(`../fixtures/${name}`)
  await using _extension = await Extension.addWebExtension(uri)

  const exists = await Command.execute('ExtensionHost.executeCommand', 'isolatedFilesystem.exists')

  if (exists !== true) {
    throw new Error(`Expected filesystem exists result true, got ${JSON.stringify(exists)}`)
  }
}
