import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.isolated-extension-completion-provider'

// Skip reason: Requires the integrated isolated extension host and the matching fixture contribution.
export const skip = true

export const test: Test = async ({ Editor, expect, Extension, FileSystem, Locator, Main, Workspace }) => {
  // arrange
  const uri = import.meta.resolve(`../fixtures/${name}`)
  await using _extension = await Extension.addWebExtension(uri)
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/test.xyz`, 'sample')
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/test.xyz`)
  await Editor.setCursor(0, 0)

  // act
  await Editor.openCompletion()

  // asser
  const completions = Locator('.EditorCompletion')
  await expect(completions).toBeVisible()
  const items = Locator('.EditorCompletionItem')
  await expect(items).toHaveCount(1)
  await expect(items).toHaveText('isolatedResult')
}
