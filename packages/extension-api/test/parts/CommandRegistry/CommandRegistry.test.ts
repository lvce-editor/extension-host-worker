import { deepStrictEqual, rejects, strictEqual, throws } from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import {
  executeCommand,
  getCommandRegistrySnapshot,
  registerCommand,
  registerCommands,
  resetCommandRegistry,
} from '../../../src/parts/CommandRegistry/CommandRegistry.ts'

afterEach(() => {
  resetCommandRegistry()
})

test('registerCommand registers and executes a command', async () => {
  const disposable = registerCommand({
    execute(value: string): string {
      return value.toUpperCase()
    },
    id: 'sample.run',
  })

  strictEqual(getCommandRegistrySnapshot().commands.length, 1)
  strictEqual(await executeCommand('sample.run', 'ready'), 'READY')

  disposable.dispose()
  strictEqual(getCommandRegistrySnapshot().commands.length, 0)
})

test('registerCommand rejects undefined command', () => {
  throws(() => {
    // @ts-expect-error testing invalid command shape
    registerCommand(undefined)
  }, /command is not defined/)
})

test('registerCommand rejects missing id', () => {
  throws(() => {
    registerCommand({
      execute(): void {},
      // @ts-expect-error testing invalid command shape
      id: undefined,
    })
  }, /command is missing id/)
})

test('registerCommand rejects missing execute function', () => {
  throws(() => {
    registerCommand({
      // @ts-expect-error testing invalid command shape
      execute: undefined,
      id: 'sample.invalid',
    })
  }, /command sample\.invalid is missing execute function/)
})

test('registerCommand rejects duplicate command id', () => {
  registerCommand({
    execute(): void {},
    id: 'sample.run',
  })

  throws(() => {
    registerCommand({
      execute(): void {},
      id: 'sample.run',
    })
  }, /command sample\.run is already registered/)
})

test('executeCommand rejects unknown command id', async () => {
  await rejects(() => executeCommand('missing.command'), /command missing\.command not found/)
})

test('getCommandRegistrySnapshot returns registered commands', () => {
  registerCommand({
    execute(): string {
      return 'ok'
    },
    id: 'sample.run',
  })

  deepStrictEqual(
    getCommandRegistrySnapshot().commands.map((command) => command.id),
    ['sample.run'],
  )
})

test('registerCommands registers and executes every command in the array', async () => {
  const disposable = registerCommands([
    {
      execute(value: string): string {
        return value.toUpperCase()
      },
      id: 'sample.upper',
    },
    {
      execute(a: number, b: number): number {
        return a + b
      },
      id: 'sample.add',
    },
    {
      execute(): string {
        return 'ok'
      },
      id: 'sample.ok',
    },
  ])

  deepStrictEqual(
    getCommandRegistrySnapshot().commands.map((command) => command.id),
    ['sample.upper', 'sample.add', 'sample.ok'],
  )
  strictEqual(await executeCommand('sample.upper', 'ready'), 'READY')
  strictEqual(await executeCommand('sample.add', 2, 3), 5)
  strictEqual(await executeCommand('sample.ok'), 'ok')

  disposable.dispose()
  strictEqual(getCommandRegistrySnapshot().commands.length, 0)
})

test('registerCommands with an empty array registers nothing and disposes cleanly', () => {
  const disposable = registerCommands([])

  strictEqual(getCommandRegistrySnapshot().commands.length, 0)
  disposable.dispose()
  disposable.dispose()
})

test('registerCommands disposing twice does not remove commands registered later under the same id', async () => {
  const disposable = registerCommands([
    {
      execute(): string {
        return 'first'
      },
      id: 'sample.run',
    },
  ])
  disposable.dispose()
  registerCommand({
    execute(): string {
      return 'second'
    },
    id: 'sample.run',
  })

  disposable.dispose()
  strictEqual(await executeCommand('sample.run'), 'second')
})

test('registerCommands rejects a non-array argument', () => {
  throws(() => {
    // @ts-expect-error testing invalid argument shape
    registerCommands(undefined)
  }, /commands must be an array/)
})

test('registerCommands rejects an invalid entry and registers nothing', () => {
  throws(() => {
    registerCommands([
      { execute(): void {}, id: 'sample.valid' },
      {
        // @ts-expect-error testing invalid command shape
        execute: undefined,
        id: 'sample.invalid',
      },
    ])
  }, /command sample\.invalid is missing execute function/)

  strictEqual(getCommandRegistrySnapshot().commands.length, 0)
})

test('registerCommands rejects an entry with a missing id and registers nothing', () => {
  throws(() => {
    registerCommands([
      { execute(): void {}, id: 'sample.valid' },
      {
        execute(): void {},
        // @ts-expect-error testing invalid command shape
        id: undefined,
      },
    ])
  }, /command is missing id/)

  strictEqual(getCommandRegistrySnapshot().commands.length, 0)
})

test('registerCommands rejects an id that is already registered and registers nothing', () => {
  registerCommand({ execute(): void {}, id: 'sample.run' })

  throws(() => {
    registerCommands([
      { execute(): void {}, id: 'sample.other' },
      { execute(): void {}, id: 'sample.run' },
    ])
  }, /command sample\.run is already registered/)

  deepStrictEqual(
    getCommandRegistrySnapshot().commands.map((command) => command.id),
    ['sample.run'],
  )
})

test('registerCommands rejects duplicate ids within the array and registers nothing', () => {
  throws(() => {
    registerCommands([
      { execute(): void {}, id: 'sample.twice' },
      { execute(): void {}, id: 'sample.twice' },
    ])
  }, /command sample\.twice is already registered/)

  strictEqual(getCommandRegistrySnapshot().commands.length, 0)
})
