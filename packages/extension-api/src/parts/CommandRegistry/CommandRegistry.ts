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

export const registerCommand = <Args extends readonly unknown[], Result>(command: Command<Args, Result>): Disposable => {
  assertCommand(command)
  commands[command.id] = {
    execute(...args: readonly unknown[]): unknown | Promise<unknown> {
      return command.execute(...(args as Args))
    },
    id: command.id,
  }
  ExtensionApiCommandRegistry.registerCommandMap(commandMap)
  return {
    dispose(): void {
      delete commands[command.id]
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
