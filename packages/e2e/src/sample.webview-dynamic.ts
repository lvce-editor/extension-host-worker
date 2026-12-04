import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.webview-dynamic'

export const test: Test = async ({ Extension, Main }) => {
  await Extension.addWebExtension(new URL(`../fixtures/${name}`, import.meta.url).toString())
  const uri = 'webview://xyz'
  await Main.openUri(uri)
  await Main.shouldHaveLayout({ groups: [{ tabs: [{ uri }] }] })
}
