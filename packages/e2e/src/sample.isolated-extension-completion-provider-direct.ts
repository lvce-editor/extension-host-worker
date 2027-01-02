import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.isolated-extension-completion-provider-direct'

// Skip reason: Requires the integrated isolated extension host and the matching fixture contribution.
export const skip = true

export const test: Test = async ({ Command, Extension }) => {
  const uri = import.meta.resolve(`../fixtures/${name}`)
  await using _extension = await Extension.addWebExtension(uri)
  const completions = await Command.execute<readonly { readonly label: string; readonly type: number }[]>(
    'Extensions.executeCompletionProvider',
    {
      languageId: 'javascript',
      text: 'const value',
      uri: '/test.js',
    },
    5,
  )

  const completion = completions[0]
  if (!completion || completion.label !== 'const value:5' || completion.type !== 1) {
    throw new Error(`Expected isolated completion result, got ${JSON.stringify(completions)}`)
  }
}
