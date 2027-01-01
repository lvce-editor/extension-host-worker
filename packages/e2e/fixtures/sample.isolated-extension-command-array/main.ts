import { activate as activateExtensionApi, registerCommands } from '@lvce-editor/api'

const activate = async (): Promise<void> => {
  await activateExtensionApi()
  registerCommands([
    {
      id: 'isolatedCommandArray.upper',
      execute(value: string): string {
        return value.toUpperCase()
      },
    },
    {
      id: 'isolatedCommandArray.add',
      execute(a: number, b: number): number {
        return a + b
      },
    },
  ])
}

await activate()
