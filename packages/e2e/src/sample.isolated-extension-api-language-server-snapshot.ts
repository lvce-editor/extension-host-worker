import type { Test } from '@lvce-editor/test-with-playwright'

const createTest = (caseName: string, expected: unknown): Test => {
  return async ({ Command, Extension }) => {
    const uri = import.meta.resolve('../fixtures/sample.isolated-extension-api-coverage')
    await using _extension = await Extension.addWebExtension(uri)

    const actual = await Command.execute('ExtensionHost.executeCommand', 'isolatedApiCoverage.run', caseName)
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      throw new Error(`Expected ${caseName} to return ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`)
    }
  }
}

export const name = 'sample.isolated-extension-api-language-server-snapshot'
export const test = createTest('language-server-snapshot', {
  languageServers: [
    {
      argv: ['--stdio'],
      id: 'sample-language-server',
      languageId: 'sample-language',
      uri: 'file:///sample-language-server.js',
    },
  ],
})
