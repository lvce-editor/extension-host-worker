import { deepStrictEqual, rejects, strictEqual, throws } from 'node:assert'
import { afterEach, test } from 'node:test'
import {
  executeLanguageProvider,
  registerFileReferenceProvider,
  executeOrganizeImportsProvider,
  executeSourceActionProvider,
  registerCodeActionsProvider,
  registerDefinitionProvider,
  registerDocumentHighlightProvider,
  registerDocumentLinkProvider,
  registerDocumentSymbolProvider,
  registerFoldingRangeProvider,
  registerLinkedEditingRangeProvider,
  registerRenameProvider,
  resetLanguageProviderRegistry,
} from '../../../src/parts/LanguageProvider/LanguageProvider.ts'

afterEach(() => {
  resetLanguageProviderRegistry()
})

test('registers and executes a language provider', async () => {
  registerDefinitionProvider({
    id: 'typescript.definition',
    languageId: 'typescript',
    provideDefinition(textDocument: unknown, offset: unknown) {
      return { offset, textDocument }
    },
  })
  const textDocument = { languageId: 'typescript', text: 'const x = 1', uri: '/test.ts' }
  deepStrictEqual(await executeLanguageProvider('definition', 'provideDefinition', textDocument, 6), {
    offset: 6,
    textDocument,
  })
})

test('dispose unregisters a language provider', async () => {
  const disposable = registerDefinitionProvider({
    id: 'typescript.definition',
    languageId: 'typescript',
    provideDefinition() {},
  })
  disposable.dispose()
  await rejects(
    executeLanguageProvider('definition', 'provideDefinition', { languageId: 'typescript' }),
    /No definition provider found for typescript/,
  )
})

test('executes the rename preparation provider', async () => {
  const textDocument = { languageId: 'typescript', text: 'const value = 1', uri: '/test.ts' }
  const preparation = { placeholder: 'value', range: { end: 11, start: 6 } }
  registerRenameProvider({
    id: 'typescript.rename',
    languageId: 'typescript',
    prepareRename(actualTextDocument: unknown, offset: unknown) {
      strictEqual(actualTextDocument, textDocument)
      strictEqual(offset, 8)
      return preparation
    },
    provideRename() {},
  })
  strictEqual(await executeLanguageProvider('rename', 'prepareRename', textDocument, 8), preparation)
})

test('returns undefined when a rename provider does not support preparation', async () => {
  registerRenameProvider({
    id: 'typescript.rename',
    languageId: 'typescript',
    provideRename() {},
  })
  strictEqual(await executeLanguageProvider('rename', 'prepareRename', { languageId: 'typescript' }, 0), undefined)
})

test('propagates errors from the rename preparation provider', async () => {
  registerRenameProvider({
    id: 'typescript.rename',
    languageId: 'typescript',
    prepareRename() {
      throw new Error('prepare failed')
    },
    provideRename() {},
  })
  await rejects(executeLanguageProvider('rename', 'prepareRename', { languageId: 'typescript' }, 0), /prepare failed/)
})

test('registers and executes a document symbol provider', async () => {
  const textDocument = { languageId: 'typescript', text: 'class App {}', uri: '/test.ts' }
  const symbols = [
    {
      children: [],
      endOffset: 12,
      kind: 'class',
      name: 'App',
      selectionEndOffset: 9,
      selectionStartOffset: 6,
      startOffset: 0,
    },
  ]
  registerDocumentSymbolProvider({
    id: 'typescript.document-symbols',
    languageId: 'typescript',
    provideDocumentSymbols(actualTextDocument) {
      strictEqual(actualTextDocument, textDocument)
      return symbols
    },
  })

  strictEqual(await executeLanguageProvider('document symbol', 'provideDocumentSymbols', textDocument), symbols)
})

test('document symbol provider registration requires provideDocumentSymbols', () => {
  throws(
    () =>
      registerDocumentSymbolProvider({ id: 'typescript.document-symbols', languageId: 'typescript' } as unknown as Parameters<
        typeof registerDocumentSymbolProvider
      >[0]),
    /document symbol provider typescript.document-symbols is missing provideDocumentSymbols function/,
  )
})

test('executes organize imports inside the isolated worker', async () => {
  let executionCount = 0
  registerCodeActionsProvider({
    id: 'typescript.code-actions',
    languageId: 'typescript',
    provideCodeActions() {
      return [
        {
          execute() {
            executionCount++
            return [{ inserted: 'import { x } from ./x' }]
          },
          kind: 'source.organizeImports',
        },
      ]
    },
  })
  deepStrictEqual(await executeOrganizeImportsProvider({ languageId: 'typescript' }), [{ inserted: 'import { x } from ./x' }])
  strictEqual(executionCount, 1)
})

test('executes the requested source action with the current document', async () => {
  const textDocument = { languageId: 'typescript', text: 'export const c = a + 1', uri: '/c.ts' }
  const edits = [{ inserted: "import { a } from './a'" }]
  registerCodeActionsProvider({
    id: 'typescript.code-actions',
    languageId: 'typescript',
    provideCodeActions(actualDocument: unknown) {
      strictEqual(actualDocument, textDocument)
      return [
        {
          execute() {
            throw new Error('wrong action')
          },
          kind: 'source.organizeImports',
        },
        {
          execute(actualDocument: unknown) {
            strictEqual(actualDocument, textDocument)
            return edits
          },
          kind: 'source.addMissingImports',
        },
      ]
    },
  })
  strictEqual(await executeSourceActionProvider(textDocument, 'source.addMissingImports'), edits)
  deepStrictEqual(await executeSourceActionProvider(textDocument, 'source.unknown'), [])
})

test('ignores source actions without an executable handler', async () => {
  registerCodeActionsProvider({
    id: 'typescript.code-actions',
    languageId: 'typescript',
    provideCodeActions() {
      return [{ kind: 'source.addMissingImports' }]
    },
  })
  deepStrictEqual(await executeSourceActionProvider({ languageId: 'typescript' }, 'source.addMissingImports'), [])
})

test('rejects invalid source action provider results', async () => {
  registerCodeActionsProvider({
    id: 'typescript.code-actions',
    languageId: 'typescript',
    provideCodeActions() {
      return null
    },
  })
  await rejects(executeSourceActionProvider({ languageId: 'typescript' }, 'source.addMissingImports'), /code actions must be of type array/)
})

test('registers a file reference provider independently of symbol references', async () => {
  const textDocument = { languageId: 'typescript', text: 'export const value = 1', uri: '/value.ts' }
  const provider = registerFileReferenceProvider({
    id: 'test.fileReferences',
    languageId: 'typescript',
    provideFileReferences(document: unknown) {
      strictEqual(document, textDocument)
      return [{ uri: '/consumer.ts' }]
    },
  })
  try {
    deepStrictEqual(await executeLanguageProvider('file reference', 'provideFileReferences', textDocument), [{ uri: '/consumer.ts' }])
    await rejects(executeLanguageProvider('reference', 'provideReferences', textDocument), /No reference provider found/)
  } finally {
    provider.dispose()
  }
  await rejects(executeLanguageProvider('file reference', 'provideFileReferences', textDocument), /No file reference provider found/)
})

test('registers and executes a folding range provider', async () => {
  const textDocument = { languageId: 'html', text: '<div>\n  a\n</div>', uri: '/test.html' }
  const ranges = [{ end: 1, start: 0 }]
  registerFoldingRangeProvider({
    id: 'html.folding',
    languageId: 'html',
    provideFoldingRanges(actualTextDocument) {
      strictEqual(actualTextDocument, textDocument)
      return ranges
    },
  })
  strictEqual(await executeLanguageProvider('folding range', 'provideFoldingRanges', textDocument), ranges)
})

test('registers and executes a document highlight provider', async () => {
  const textDocument = { languageId: 'html', text: '<div></div>', uri: '/test.html' }
  const highlights = [
    { endOffset: 4, startOffset: 1 },
    { endOffset: 10, startOffset: 7 },
  ]
  registerDocumentHighlightProvider({
    id: 'html.highlight',
    languageId: 'html',
    provideDocumentHighlights(actualTextDocument, offset) {
      strictEqual(actualTextDocument, textDocument)
      strictEqual(offset, 2)
      return highlights
    },
  })
  strictEqual(await executeLanguageProvider('document highlight', 'provideDocumentHighlights', textDocument, 2), highlights)
})

test('registers and executes a linked editing range provider', async () => {
  const textDocument = { languageId: 'html', text: '<div></div>', uri: '/test.html' }
  const result = {
    ranges: [
      { endOffset: 4, startOffset: 1 },
      { endOffset: 10, startOffset: 7 },
    ],
  }
  registerLinkedEditingRangeProvider({
    id: 'html.linked-editing',
    languageId: 'html',
    provideLinkedEditingRanges(actualTextDocument, offset) {
      strictEqual(actualTextDocument, textDocument)
      strictEqual(offset, 1)
      return result
    },
  })
  strictEqual(await executeLanguageProvider('linked editing range', 'provideLinkedEditingRanges', textDocument, 1), result)
})

test('registers and executes a document link provider', async () => {
  const textDocument = { languageId: 'html', text: '<a href="b.html"></a>', uri: '/a.html' }
  const links = [{ endOffset: 15, startOffset: 9, target: '/b.html' }]
  registerDocumentLinkProvider({
    id: 'html.links',
    languageId: 'html',
    provideDocumentLinks(actualTextDocument) {
      strictEqual(actualTextDocument, textDocument)
      return links
    },
  })
  strictEqual(await executeLanguageProvider('document link', 'provideDocumentLinks', textDocument), links)
})

test('editor language providers require their provider functions', () => {
  throws(
    () => registerFoldingRangeProvider({ id: 'html.folding', languageId: 'html' } as unknown as Parameters<typeof registerFoldingRangeProvider>[0]),
    /missing provideFoldingRanges function/,
  )
  throws(
    () =>
      registerDocumentHighlightProvider({ id: 'html.highlight', languageId: 'html' } as unknown as Parameters<
        typeof registerDocumentHighlightProvider
      >[0]),
    /missing provideDocumentHighlights function/,
  )
  throws(
    () =>
      registerLinkedEditingRangeProvider({ id: 'html.linked-editing', languageId: 'html' } as unknown as Parameters<
        typeof registerLinkedEditingRangeProvider
      >[0]),
    /missing provideLinkedEditingRanges function/,
  )
  throws(
    () => registerDocumentLinkProvider({ id: 'html.links', languageId: 'html' } as unknown as Parameters<typeof registerDocumentLinkProvider>[0]),
    /missing provideDocumentLinks function/,
  )
})
