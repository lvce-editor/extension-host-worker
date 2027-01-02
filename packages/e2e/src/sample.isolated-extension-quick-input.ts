import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.isolated-extension-quick-input'

// Skip reason: Requires the integrated isolated extension host and the matching fixture contribution.
export const skip = true

export const test: Test = async ({ expect, Extension, Locator, QuickPick }) => {
  const uri = import.meta.resolve(`../fixtures/${name}`)
  await using _extension = await Extension.addWebExtension(uri)

  await QuickPick.open()
  await QuickPick.setValue('>isolatedQuickPickSample')
  await QuickPick.selectItem('Isolated Quick Pick Sample', { waitUntil: 'quickPick' })

  const quickPick = Locator('.QuickPick')
  await expect(quickPick).toBeVisible()

  const input = quickPick.locator('input')
  await expect(input).toBeVisible()
  await expect(input).toHaveAttribute('placeholder', 'Select isolated option')

  const targetLocator = Locator('.QuickPick .QuickPickItemLabel').nth(0)
  await expect(targetLocator).toHaveText('Isolated Option 1')
  const targetLocator2 = Locator('.QuickPick .QuickPickItemLabel').nth(1)
  await expect(targetLocator2).toHaveText('Isolated Option 2')
  const targetLocator3 = Locator('.QuickPick .QuickPickItemLabel').nth(2)
  await expect(targetLocator3).toHaveText('Isolated Option 3')

  await QuickPick.selectItem('Isolated Option 1')

  await expect(quickPick).toBeHidden()
}
