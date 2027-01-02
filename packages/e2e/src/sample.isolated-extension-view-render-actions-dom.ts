import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.isolated-extension-view-render-actions-dom'

// Skip reason: Requires the integrated isolated extension host and the matching fixture contribution.
export const skip = true

export const test: Test = async ({ ActivityBar, expect, Extension, Locator }) => {
  const uri = new URL(`../fixtures/${name}`, import.meta.url).toString()
  await using _extension = await Extension.addWebExtension(uri)
  await ActivityBar.toggleActivityBarItem('sample.views.renderActionsDom')

  const action = Locator('.CustomSidebarAction')
  await expect(action).toBeVisible()
  await expect(action).toHaveText('Custom action')
}
