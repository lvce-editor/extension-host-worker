import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.status-bar-item-provider-duplicate'

// Skip reason: Requires the integrated status bar and extension provider fixture.
export const skip = 1

export const test: Test = async ({ expect, Extension, Locator }) => {
  const uri = import.meta.resolve(`../fixtures/${name}`)
  await using _extension = await Extension.addWebExtension(uri)

  const item = Locator('.StatusBarItem[name="xyz"]')
  await expect(item).toBeVisible()
  await expect(item).toHaveText('passed')
}
