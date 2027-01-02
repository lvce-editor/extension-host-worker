import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.isolated-extension-output-channel-visible'

// Skip reason: Requires the integrated isolated extension host and the matching fixture contribution.
export const skip = true

export const test: Test = async ({ expect, Extension, Locator, Panel }) => {
  const uri = import.meta.resolve(`../fixtures/${name}`)
  await using _extension = await Extension.addWebExtension(uri)

  await Panel.open('Output')
  await Panel.selectIndex(1)

  const option = Locator('[name="output"] option[value="sample-output-visible"]')
  await expect(option).toHaveText('Sample Output Visible')
}
