import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.isolated-extension-view-csp-violation'

// Skip reason: Requires the integrated isolated extension host and the matching fixture contribution.
export const skip = true

export const test: Test = async ({ ActivityBar, expect, Extension, Locator }) => {
  const uri = new URL(`../fixtures/${name}`, import.meta.url).toString()
  await using _extension = await Extension.addWebExtension(uri)

  const item = Locator('.ActivityBarItem[title="CSP Violation"]')
  await expect(item).toBeVisible()
  await ActivityBar.toggleActivityBarItem('sample.views.cspViolation')

  const iframe = Locator('iframe.ExtensionViewIframe[title="CSP Violation"]')
  const scriptBlocked = Locator('#result')
  await expect(iframe).toBeVisible()
  await expect(scriptBlocked).toHaveText('script blocked')
}
