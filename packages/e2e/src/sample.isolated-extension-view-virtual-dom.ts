import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.isolated-extension-view-virtual-dom'

// Skip reason: Requires the integrated isolated extension host and the matching fixture contribution.
export const skip = true

export const test: Test = async ({ ActivityBar, expect, Extension, Locator }) => {
  const uri = new URL(`../fixtures/${name}`, import.meta.url).toString()
  await using _extension = await Extension.addWebExtension(uri)

  const item = Locator('.ActivityBarItem[title="Virtual DOM"]')
  await expect(item).toBeVisible()
  await expect(item).toHaveAttribute('aria-selected', 'false')

  await ActivityBar.toggleActivityBarItem('sample.views.virtualDom')

  const view = Locator('.VirtualDomSample')
  await expect(item).toHaveAttribute('aria-selected', 'true')
  await expect(view).toContainText('Virtual DOM Sample View')
  await expect(view).toContainText('Context uid:')
  await expect(view).toContainText('Rendered by an isolated extension')
}
