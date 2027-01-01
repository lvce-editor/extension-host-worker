import type { Command } from '../Command/Command.ts'
import type { CommandRegistrySnapshot } from '../CommandRegistrySnapshot/CommandRegistrySnapshot.ts'
import type { Disposable } from '../Disposable/Disposable.ts'
import type { RegisteredCommand } from '../RegisteredCommand/RegisteredCommand.ts'
import * as ExtensionApiCommandRegistry from '../ExtensionApiCommandRegistry/ExtensionApiCommandRegistry.ts'
import { ExtensionApiError } from '../ExtensionApiError/ExtensionApiError.ts'

const commands: Record<string, RegisteredCommand> = Object.create(null)

const assertCommand = (command: Pick<Command<never[]>, 'id' | 'execute'>): void => {
  if (!command) {
    throw new ExtensionApiError('command is not defined')
  }
  if (typeof command.id !== 'string' || command.id.length === 0) {
    throw new ExtensionApiError('command is missing id')
  }
  if (typeof command.execute !== 'function') {
    throw new ExtensionApiError(`command ${command.id} is missing execute function`)
  }
  if (command.id in commands) {
    throw new ExtensionApiError(`command ${command.id} is already registered`)
  }
}

const addCommand = <Args extends readonly unknown[], Result>(command: Command<Args, Result>): void => {
  commands[command.id] = {
    execute(...args: readonly unknown[]): unknown | Promise<unknown> {
      return command.execute(...(args as Args))
    },
    id: command.id,
  }
}

const removeCommand = (id: string): void => {
  delete commands[id]
}

export const registerCommand = <Args extends readonly unknown[], Result>(command: Command<Args, Result>): Disposable => {
  assertCommand(command)
  addCommand(command)
  ExtensionApiCommandRegistry.registerCommandMap(commandMap)
  return {
    dispose(): void {
      removeCommand(command.id)
    },
  }
}

// Registers every command in the array. Either all commands are registered or none are:
// the whole array is validated (including duplicate ids within the array) before any is added.
// The returned disposable removes all of them; calling dispose more than once is a no-op.
export const registerCommands = (newCommands: readonly Command<never[], unknown>[]): Disposable => {
  if (!Array.isArray(newCommands)) {
    throw new ExtensionApiError('commands must be an array')
  }
  const ids = new Set<string>()
  for (const command of newCommands) {
    assertCommand(command)
    if (ids.has(command.id)) {
      throw new ExtensionApiError(`command ${command.id} is already registered`)
    }
    ids.add(command.id)
  }
  for (const command of newCommands) {
    addCommand(command)
  }
  ExtensionApiCommandRegistry.registerCommandMap(commandMap)
  let disposed = false
  return {
    dispose(): void {
      if (disposed) {
        return
      }
      disposed = true
      for (const id of ids) {
        removeCommand(id)
      }
    },
  }
}

export const getCommandRegistrySnapshot = (): CommandRegistrySnapshot => {
  return {
    commands: Object.values(commands).map((command) => ({
      id: command.id,
    })),
  }
}

export const executeCommand = async (id: string, ...args: readonly unknown[]): Promise<unknown> => {
  const command = commands[id]
  if (!command) {
    throw new ExtensionApiError(`command ${id} not found`)
  }
  return command.execute(...args)
}

const commandMap = {
  'ExtensionApi.executeCommand': executeCommand,
  'ExtensionApi.getCommandRegistrySnapshot': getCommandRegistrySnapshot,
}

export const resetCommandRegistry = (): void => {
  for (const id of Object.keys(commands)) {
    delete commands[id]
  }
}
