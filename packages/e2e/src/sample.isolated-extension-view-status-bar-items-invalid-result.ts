import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.isolated-extension-view-status-bar-items-invalid-result'

// Requires the released extension API in the e2e editor build.
export const skip = true

export const test: Test = async ({ ActivityBar, expect, Extension, Locator }) => {
  const uri = new URL(`../fixtures/${name}`, import.meta.url).toString()
  await using _extension = await Extension.addWebExtension(uri)
  await ActivityBar.toggleActivityBarItem('sample.views.statusBarItemsInvalidResult')

  const errorMessage = Locator('.ViewletErrorMessage')
  await expect(errorMessage).toContainText('view renderStatusBarItems result must be an array')
}
