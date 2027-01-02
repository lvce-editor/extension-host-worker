import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.isolated-extension-view-not-contributed'

// Skip reason: Requires the integrated isolated extension host and the matching fixture contribution.
export const skip = true

const expectAddWebExtensionToThrow = async (
  Extension: Pick<Parameters<Test>[0]['Extension'], 'addWebExtension'>,
  uri: string,
  expectedMessage: string,
): Promise<void> => {
  try {
    await using _extension = await Extension.addWebExtension(uri)
    throw new Error('expected extension activation to fail')
  } catch (error) {
    if (error instanceof Error && error.message.includes(expectedMessage)) {
      return
    }
    throw error
  }
}

export const test: Test = async ({ Extension }) => {
  const uri = new URL(`../fixtures/${name}`, import.meta.url).toString()
  await expectAddWebExtensionToThrow(Extension, uri, 'view sample.views.notContributed is registered but not contributed in extension.json')
}
