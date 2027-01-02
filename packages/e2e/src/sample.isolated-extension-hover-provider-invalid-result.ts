import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.isolated-extension-hover-provider-invalid-result'

// Skip reason: Requires the integrated isolated extension host and the matching fixture contribution.
export const skip = true

const expectCommandToThrow = async (Command: Pick<Parameters<Test>[0]['Command'], 'execute'>, expectedMessage: string): Promise<void> => {
  try {
    await Command.execute('ExtensionHostHover.execute', 1, 0)
  } catch (error) {
    if (error instanceof Error && error.message.includes(expectedMessage)) {
      return
    }
    throw error
  }
  throw new Error(`Expected hover provider to throw ${expectedMessage}`)
}

export const test: Test = async ({ Command, Extension }) => {
  const uri = import.meta.resolve(`../fixtures/${name}`)
  await using _extension = await Extension.addWebExtension(uri)
  await Command.execute('ExtensionHostTextDocument.syncFull', '/test.js', 1, 'javascript', 'const value = 1')
  await expectCommandToThrow(Command, 'invalid hover result: hover must be of type object or undefined but is "invalid hover"')
}
