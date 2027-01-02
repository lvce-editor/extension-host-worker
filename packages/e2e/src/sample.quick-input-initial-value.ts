import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.quick-input-initial-value'

// Skip reason: Requires the editor integration that activates the sample extension contribution.
export const skip = true

export const test: Test = async ({ expect, Extension, Locator, Main, QuickPick }) => {
  await Main.closeAllEditors()
  const uri = import.meta.resolve(`../fixtures/${name}`)
  await using _extension = await Extension.addWebExtension(uri)
  await QuickPick.open()
  await QuickPick.setValue('>quickPickSample')

  // act
  await QuickPick.selectItem('Quick Pick Sample', { waitUntil: 'quickPick' })

  // assert
  const quickPickInput = Locator('.QuickPick input')
  await expect(quickPickInput).toBeVisible()
  await expect(quickPickInput).toHaveAttribute('placeholder', 'Select option')
}
