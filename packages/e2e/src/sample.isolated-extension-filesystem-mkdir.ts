import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.isolated-extension-filesystem-mkdir'

// Skip reason: Requires the integrated isolated extension host and the matching fixture contribution.
export const skip = true

export const test: Test = async ({ Command, Extension, FileSystem }) => {
  const uri = import.meta.resolve(`../fixtures/${name}`)
  const tmpDir = await FileSystem.getTmpDir()
  const targetUri = `${tmpDir}/filesystem-mkdir`
  await using _extension = await Extension.addWebExtension(uri)

  await Command.execute('ExtensionHost.executeCommand', 'isolatedFilesystem.mkdir', targetUri)

  await FileSystem.shouldHaveFolder(targetUri)
}
