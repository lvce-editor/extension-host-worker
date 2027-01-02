import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.quick-input'

// Skip reason: Requires the editor integration that activates the sample extension contribution.
export const skip = true

export const test: Test = async ({ expect, Extension, Locator, Main, QuickPick }) => {
  await Main.closeAllEditors()
  const uri = import.meta.resolve(`../fixtures/${name}`)
  await using _extension = await Extension.addWebExtension(uri)
  await QuickPick.open()
  await QuickPick.setValue('>quickPickSample')
  await QuickPick.selectItem('Quick Pick Sample', { waitUntil: 'quickPick' })

  // assert - verify quick pick is displayed
  const quickPick = Locator('.QuickPick')
  await expect(quickPick).toBeVisible()

  const input = quickPick.locator('input')
  await expect(input).toBeVisible()
  await expect(input).toHaveAttribute('placeholder', 'Select option')

  const targetLocator = Locator('.QuickPick .QuickPickItemLabel').nth(0)
  await expect(targetLocator).toHaveText('Option 1')
  const targetLocator2 = Locator('.QuickPick .QuickPickItemLabel').nth(1)
  await expect(targetLocator2).toHaveText('Option 2')
  const targetLocator3 = Locator('.QuickPick .QuickPickItemLabel').nth(2)
  await expect(targetLocator3).toHaveText('Option 3')

  await QuickPick.selectItem('Option 1')

  await expect(quickPick).toBeHidden()
}
