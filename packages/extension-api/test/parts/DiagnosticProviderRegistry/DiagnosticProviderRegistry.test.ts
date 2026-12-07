import { deepStrictEqual } from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import type { Diagnostic } from '../../../src/parts/DiagnosticResult/DiagnosticResult.ts'
import {
  executeDiagnosticProvider,
  registerDiagnosticProvider,
  resetDiagnosticProviderRegistry,
} from '../../../src/parts/DiagnosticProviderRegistry/DiagnosticProviderRegistry.ts'

const textDocument = {
  documentId: 1,
  languageId: 'sample',
  text: 'import x from "x"',
  uri: '/workspace/sample.txt',
}

afterEach(() => {
  resetDiagnosticProviderRegistry()
})

test('executeDiagnosticProvider preserves diagnostic actions', async () => {
  const diagnostic: Diagnostic = {
    actions: [{ args: ['/workspace'], command: 'sample.installDependencies', label: 'Install Dependencies' }],
    columnIndex: 0,
    endColumnIndex: 6,
    endRowIndex: 0,
    message: 'Dependencies are not installed',
    rowIndex: 0,
    type: 'error',
  }
  registerDiagnosticProvider({
    id: 'sample.diagnostics',
    languageId: 'sample',
    provideDiagnostics() {
      return [diagnostic]
    },
  })

  const diagnostics = await executeDiagnosticProvider(textDocument)

  deepStrictEqual(diagnostics, [diagnostic])
})
