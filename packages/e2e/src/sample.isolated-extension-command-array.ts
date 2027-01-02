import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.isolated-extension-command-array'

export const test: Test = async ({ Command, Extension }) => {
  const uri = import.meta.resolve(`../fixtures/${name}`)
  await using _extension = await Extension.addWebExtension(uri)

  const upper = await Command.execute('ExtensionHost.executeCommand', 'isolatedCommandArray.upper', 'ready')
  if (upper !== 'READY') {
    throw new Error(`Expected upper command to return "READY", got ${JSON.stringify(upper)}`)
  }

  const sum = await Command.execute('ExtensionHost.executeCommand', 'isolatedCommandArray.add', 2, 3)
  if (sum !== 5) {
    throw new Error(`Expected add command to return 5, got ${JSON.stringify(sum)}`)
  }
}
