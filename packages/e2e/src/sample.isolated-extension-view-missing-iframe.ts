import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.isolated-extension-view-missing-iframe'

// Skip reason: Requires the integrated isolated extension host and the matching fixture contribution.
export const skip = true

export const test: Test = async ({ ActivityBar, expect, Extension, Locator }) => {
  const uri = new URL(`../fixtures/${name}`, import.meta.url).toString()
  await using _extension = await Extension.addWebExtension(uri)

  const item = Locator('.ActivityBarItem[title="Missing Iframe"]')
  await expect(item).toBeVisible()
  await ActivityBar.toggleActivityBarItem('sample.views.missingIframe')

  const errorMessage = Locator('.ViewletErrorMessage')
  await expect(errorMessage).toContainText('view sample.views.missingIframe is missing iframe contribution')
}
