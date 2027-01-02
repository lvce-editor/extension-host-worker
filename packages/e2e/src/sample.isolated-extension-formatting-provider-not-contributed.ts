import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.isolated-extension-formatting-provider-not-contributed'

// Skip reason: Requires the integrated isolated extension host and the matching fixture contribution.
export const skip = true

const expectAddWebExtensionToThrow = async (
  Extension: Pick<Parameters<Test>[0]['Extension'], 'addWebExtension'>,
  uri: string,
  expectedMessage: string,
): Promise<void> => {
  try {
    await using _extension = await Extension.addWebExtension(uri)
  } catch (error) {
    if (error instanceof Error && error.message.includes(expectedMessage)) {
      return
    }
    throw error
  }
  throw new Error(`Expected addWebExtension to throw ${expectedMessage}`)
}

export const test: Test = async ({ Extension }) => {
  const uri = import.meta.resolve(`../fixtures/${name}`)
  await expectAddWebExtensionToThrow(
    Extension,
    uri,
    'formatting provider isolatedFormattingMissingContribution is registered but not contributed in extension.json',
  )
}
