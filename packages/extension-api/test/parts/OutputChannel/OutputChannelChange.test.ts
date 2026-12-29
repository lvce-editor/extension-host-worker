import { ExtensionManagementWorker } from '@lvce-editor/rpc-registry'
import { deepStrictEqual, strictEqual } from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import 'fake-indexeddb/auto'
import { activateOutputChannels, createOutputChannel, resetOutputChannelRegistry } from '../../../src/parts/OutputChannel/OutputChannel.ts'

const command = 'Extensions.handleOutputChannelChange'

afterEach(() => {
  resetOutputChannelRegistry()
})

test('reports a change after every kind of write', async () => {
  const contents: string[] = []
  using mockRpc = ExtensionManagementWorker.registerMockRpc({
    async [command](): Promise<void> {
      contents.push(await output.getLogs())
    },
  })
  const output = createOutputChannel('sample-output')
  activateOutputChannels()

  await output.append('a')
  await waitForReports(contents, 1)
  await output.appendLine('b')
  await waitForReports(contents, 2)
  await output.replace('c')
  await waitForReports(contents, 3)
  await output.clear()
  await waitForReports(contents, 4)

  deepStrictEqual(contents, ['a', 'ab\n', 'c', ''])
  deepStrictEqual(mockRpc.invocations, [
    [command, 'sample-output'],
    [command, 'sample-output'],
    [command, 'sample-output'],
    [command, 'sample-output'],
  ])
})

test('combines changes while a report is pending without delaying writes', async () => {
  const pending = Promise.withResolvers<void>()
  using mockRpc = ExtensionManagementWorker.registerMockRpc({
    [command]: () => pending.promise,
  })
  const output = createOutputChannel('sample-output')
  activateOutputChannels()

  for (let i = 0; i < 10; i++) {
    await output.append(`${i}`)
  }
  strictEqual(await output.getLogs(), '0123456789')
  strictEqual(mockRpc.invocations.length, 1)

  pending.resolve()
  await waitForReports(mockRpc.invocations, 2)
  await setImmediate()
  strictEqual(mockRpc.invocations.length, 2)
})

test('keeps writing and reporting when a report fails', async () => {
  using mockRpc = ExtensionManagementWorker.registerMockRpc({
    [command]() {
      throw new Error(`Command not found ${command}`)
    },
  })
  const output = createOutputChannel('sample-output')
  activateOutputChannels()

  await output.append('a')
  await waitForReports(mockRpc.invocations, 1)
  await setImmediate()
  await output.append('b')
  await waitForReports(mockRpc.invocations, 2)

  strictEqual(await output.getLogs(), 'ab')
})

const waitForReports = async (reports: readonly unknown[], count: number): Promise<void> => {
  for (let i = 0; i < 1000 && reports.length < count; i++) {
    await setImmediate()
  }
  strictEqual(reports.length, count)
}
