import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.webview-dynamic'

export const test: Test = async ({ Extension, Main, WebView }) => {
  await Extension.addWebExtension(new URL(`../fixtures/${name}`, import.meta.url).toString())
  await Main.openUri('webview://xyz')
  const view = await WebView.fromId('xyz')
  const counterButton = view.locator('button')
  await view.expect(counterButton).toHaveText('0')
}
