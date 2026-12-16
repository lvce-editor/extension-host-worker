import { ExtensionManagementWorker } from '@lvce-editor/rpc-registry'
import { deepStrictEqual, strictEqual } from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { getJsonValidations } from '../../../src/parts/JsonValidation/JsonValidation.ts'

interface MockRpcDisposable {
  [Symbol.dispose](): void
}

let mockRpc: MockRpcDisposable | undefined

afterEach(() => {
  mockRpc?.[Symbol.dispose]()
  mockRpc = undefined
})

const registerExtensions = (platform: number, extensions: readonly unknown[]): void => {
  mockRpc = ExtensionManagementWorker.registerMockRpc({
    async 'Extensions.executeCommand'(id: string): Promise<unknown> {
      strictEqual(id, 'Layout.getPlatform')
      return platform
    },
    async 'Extensions.getAllExtensions'(assetDir: string, actualPlatform: number): Promise<readonly unknown[]> {
      deepStrictEqual([assetDir, actualPlatform], ['', platform])
      return extensions
    },
  })
}

test('getJsonValidations returns absolute schema urls unchanged', async () => {
  registerExtensions(2, [
    {
      jsonValidation: [
        { fileMatch: '.prettierrc', url: 'https://json.schemastore.org/prettierrc' },
        { fileMatch: ['.prettierrc.json', '.prettierrc.json5'], url: 'https://json.schemastore.org/prettierrc' },
      ],
      path: '/test/builtin.prettier',
    },
  ])

  const result = await getJsonValidations()

  deepStrictEqual(result, [
    { fileMatch: ['.prettierrc'], url: 'https://json.schemastore.org/prettierrc' },
    { fileMatch: ['.prettierrc.json', '.prettierrc.json5'], url: 'https://json.schemastore.org/prettierrc' },
  ])
})

test('getJsonValidations resolves relative schema urls against the extension path', async () => {
  registerExtensions(2, [
    {
      jsonValidation: [
        { fileMatch: 'package.json', url: './schemas/package.schema.json' },
        { fileMatch: 'other.json', url: 'schemas/../other.schema.json' },
      ],
      path: '/test/builtin.prettier',
    },
    {
      jsonValidation: [{ fileMatch: 'tsconfig.json', url: './schemas/tsconfig.schema.json' }],
      path: 'C:\\extensions\\builtin.typescript',
    },
  ])

  const result = await getJsonValidations()

  deepStrictEqual(result, [
    { fileMatch: ['package.json'], url: '/test/builtin.prettier/schemas/package.schema.json' },
    { fileMatch: ['other.json'], url: '/test/builtin.prettier/other.schema.json' },
    { fileMatch: ['tsconfig.json'], url: 'C:/extensions/builtin.typescript/schemas/tsconfig.schema.json' },
  ])
})

test('getJsonValidations resolves relative schema urls against an extension uri', async () => {
  registerExtensions(1, [
    {
      jsonValidation: [{ fileMatch: 'package.json', url: './schemas/package.schema.json' }],
      path: '/extensions/builtin.prettier',
      uri: 'https://example.com/extensions/builtin.prettier',
    },
  ])

  const result = await getJsonValidations()

  deepStrictEqual(result, [{ fileMatch: ['package.json'], url: 'https://example.com/extensions/builtin.prettier/schemas/package.schema.json' }])
})

test('getJsonValidations skips disabled extensions and invalid contributions', async () => {
  registerExtensions(2, [
    {
      disabled: true,
      jsonValidation: [{ fileMatch: '.prettierrc', url: 'https://json.schemastore.org/prettierrc' }],
      path: '/test/disabled',
    },
    {
      jsonValidation: [
        null,
        { fileMatch: '.a', url: '' },
        { fileMatch: '', url: 'https://example.com/a.json' },
        { fileMatch: [1, ''], url: 'https://example.com/b.json' },
        { fileMatch: '.c', url: 'https://example.com/c.json' },
      ],
    },
    {
      jsonValidation: [{ fileMatch: '.d', url: './d.json' }],
    },
    {
      jsonValidation: 'invalid',
    },
    {},
  ])

  const result = await getJsonValidations()

  deepStrictEqual(result, [{ fileMatch: ['.c'], url: 'https://example.com/c.json' }])
})
