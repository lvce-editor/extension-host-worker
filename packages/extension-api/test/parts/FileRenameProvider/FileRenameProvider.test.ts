import { deepStrictEqual, rejects, throws } from 'node:assert'
import { afterEach, test } from 'node:test'
import type { FileRenameEdit } from '../../../src/parts/FileRenameProvider/FileRenameProvider.ts'
import {
  executeFileRenameProvider,
  registerFileRenameProvider,
  resetFileRenameProviderRegistry,
} from '../../../src/parts/FileRenameProvider/FileRenameProvider.ts'

afterEach(() => {
  resetFileRenameProviderRegistry()
})

const files = [{ isFolder: false, newUri: 'file:///test/b.ts', oldUri: 'file:///test/a.ts' }]
const textDocuments = [{ text: "import './a.ts'", uri: 'file:///test/main.ts' }]
const edits = [{ edits: [{ deleted: 6, inserted: './b.ts', offset: 8 }], uri: 'file:///test/main.ts' }]

test('registers and executes a file rename provider', async () => {
  const calls: unknown[] = []
  registerFileRenameProvider({
    id: 'test.rename',
    async provideFileRenameEdits(...args) {
      calls.push(args)
      return edits
    },
  })
  deepStrictEqual(await executeFileRenameProvider('test.rename', files, textDocuments), edits)
  deepStrictEqual(calls, [[files, textDocuments]])
})

test('dispose unregisters a file rename provider', async () => {
  const provider = { id: 'test.rename', provideFileRenameEdits: () => [] }
  registerFileRenameProvider(provider).dispose()
  await rejects(executeFileRenameProvider('test.rename', files, []), /No file rename provider found with id test.rename/)
  registerFileRenameProvider(provider)
})

test('disposing an earlier registration keeps the current provider', async () => {
  const first = registerFileRenameProvider({ id: 'test.rename', provideFileRenameEdits: () => [] })
  first.dispose()
  registerFileRenameProvider({ id: 'test.rename', provideFileRenameEdits: () => edits })
  first.dispose()
  deepStrictEqual(await executeFileRenameProvider('test.rename', files, []), edits)
})

test('rejects invalid providers', () => {
  // @ts-expect-error -- extensions can pass invalid providers at runtime
  throws(() => registerFileRenameProvider(undefined), /file rename provider is not defined/)
  // @ts-expect-error -- extensions can pass invalid providers at runtime
  throws(() => registerFileRenameProvider({ provideFileRenameEdits: () => [] }), /missing id/)
  // @ts-expect-error -- extensions can pass invalid providers at runtime
  throws(() => registerFileRenameProvider({ id: 'test.rename' }), /missing provideFileRenameEdits function/)
  registerFileRenameProvider({ id: 'test.rename', provideFileRenameEdits: () => [] })
  throws(() => registerFileRenameProvider({ id: 'test.rename', provideFileRenameEdits: () => [] }), /already registered/)
})

for (const [name, result] of [
  ['a missing result', undefined],
  ['an item without uri', [{ edits: [] }]],
  ['an item without edits', [{ uri: 'file:///test/main.ts' }]],
  ['a missing text edit', [{ edits: [undefined], uri: 'file:///test/main.ts' }]],
  ['a negative offset', [{ edits: [{ deleted: 0, inserted: '', offset: -1 }], uri: 'file:///test/main.ts' }]],
  ['a missing inserted text', [{ edits: [{ deleted: 0, offset: 0 }], uri: 'file:///test/main.ts' }]],
] as const) {
  test(`rejects ${name}`, async () => {
    registerFileRenameProvider({ id: 'test.rename', provideFileRenameEdits: () => result as unknown as readonly FileRenameEdit[] })
    await rejects(executeFileRenameProvider('test.rename', files, []), /invalid file rename result/)
  })
}
