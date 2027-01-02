import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.isolated-extension-view-iframe-load-error'

// Skip reason: Requires the integrated isolated extension host and the matching fixture contribution.
export const skip = true

export const test: Test = async ({ ActivityBar, expect, Extension, Locator }) => {
  const uri = new URL(`../fixtures/${name}`, import.meta.url).toString()
  await using _extension = await Extension.addWebExtension(uri)

  const item = Locator('.ActivityBarItem[title="Load Error"]')
  await expect(item).toBeVisible()
  await ActivityBar.toggleActivityBarItem('sample.views.loadError')

  const iframe = Locator('iframe.ExtensionViewIframe[title="Load Error"]')
  const errorMessage = Locator('.ViewletErrorMessage')
  await expect(iframe).toBeVisible()
  await expect(errorMessage).toContainText('Failed to load extension view iframe')
}
