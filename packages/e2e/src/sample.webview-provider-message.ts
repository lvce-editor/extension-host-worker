import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.webview-provider-message'

// Skip reason: Requires the integrated editor runtime and its extension webview provider.
export const skip = true

export const test: Test = async ({ expect, Extension, FileSystem, Main, WebView }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(new URL(`../fixtures/${name}`, import.meta.url).toString())
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/test.xyz`, `a`)

  // act
  await Main.openUri(`${tmpDir}/test.xyz`)

  // assert
  const webView = await WebView.fromId('xyz')
  const body = webView.locator('body')

  await expect(body).toHaveText('124')
}
