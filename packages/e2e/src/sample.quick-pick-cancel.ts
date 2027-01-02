import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.quick-pick-cancel'

// Skip reason: Requires the editor integration that activates the sample extension contribution.
export const skip = 1

export const test: Test = async ({ expect, Extension, KeyBoard, Locator, QuickPick }) => {
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.quick-pick'))

  const result = Locator('.StatusBarItem[name="quickpick.result"]')
  await expect(result).toBeVisible()
  await expect(result).toHaveText('idle')

  await QuickPick.open()
  await QuickPick.setValue('>quickPickBranches')
  await QuickPick.selectItem('Quick Pick Branches')

  const quickPick = Locator('.QuickPick')
  await expect(quickPick).toBeVisible()

  await KeyBoard.press('Escape')

  await expect(quickPick).toBeHidden()
  await expect(result).toHaveText('canceled')
}
