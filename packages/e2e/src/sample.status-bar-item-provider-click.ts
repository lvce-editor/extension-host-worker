import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.status-bar-item-provider-click'

// Skip reason: Requires the integrated status bar and extension provider fixture.
export const skip = 1

export const test: Test = async ({ expect, Extension, FileSystem, Locator, QuickPick, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await Workspace.setUri(tmpDir)
  const uri = import.meta.resolve(`../fixtures/${name}`)
  await using _extension = await Extension.addWebExtension(uri)
  const item = Locator('.StatusBarItem[name="xyz"]')
  await expect(item).toBeVisible()

  await QuickPick.open()
  await QuickPick.handleInput('>xyz')

  // act
  await QuickPick.selectIndex(0)

  // assert
  await expect(item).toHaveText('1')
}
