import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.webview-dynamic'

// eslint-disable-next-line e2e/require-assertion -- The standalone fixture exercises the open request and lacks the integrated editor layout and webview metadata APIs.
export const test: Test = async ({ Extension, Main }) => {
  await using _extension = await Extension.addWebExtension(new URL(`../fixtures/${name}`, import.meta.url).toString())
  await Main.openUri('webview://xyz')
}
