import { ExtensionManagementWorker } from '@lvce-editor/rpc-registry'
import { deepStrictEqual, rejects, strictEqual, throws } from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import type { View, ViewRenderOutput, VirtualDomViewInstance } from '../../../src/parts/View/View.ts'
import { executeCommand, getCommandRegistrySnapshot } from '../../../src/parts/CommandRegistry/CommandRegistry.ts'
import * as PublicViewletStates from '../../../src/parts/PublicViewletStates/PublicViewletStates.ts'
import { getStatusBarItems } from '../../../src/parts/StatusBarItemProviderRegistry/StatusBarItemProviderRegistry.ts'
import {
  createViewInstance,
  dispatchViewEvent,
  disposeViewInstance,
  executeViewProvider,
  getViewInstanceState,
  getViewActions,
  getViewActionsDom,
  getViewMenuEntries,
  getViewRegistrySnapshot,
  registerView,
  renderViewInstance,
  resetViewRegistry,
  saveViewInstanceState,
  setViewInstanceActive,
  setViewInstanceState,
} from '../../../src/parts/ViewRegistry/ViewRegistry.ts'

interface MockRpcDisposable {
  [Symbol.dispose](): void
}

let mockRpc: MockRpcDisposable | undefined

interface CounterViewInstance extends VirtualDomViewInstance {
  readonly value: number
}

interface UidViewInstance extends VirtualDomViewInstance {
  readonly uid: number
}

beforeEach(() => {
  resetViewRegistry()
})

afterEach(() => {
  resetViewRegistry()
  mockRpc?.[Symbol.dispose]()
  mockRpc = undefined
})

test('registerView registers and executes a view provider', () => {
  registerView({
    create() {
      return 'created'
    },
    icon: 'symbol-beaker',
    id: 'sample.views.testing',
    title: 'Testing',
  })

  strictEqual(executeViewProvider('sample.views.testing'), 'created')
  deepStrictEqual(getViewRegistrySnapshot(), {
    views: [
      {
        displayName: 'Testing',
        icon: 'symbol-beaker',
        id: 'sample.views.testing',
        name: undefined,
        preferredLocation: 'sideBar',
        title: 'Testing',
      },
    ],
  })
})

test('registerView uses displayName as canonical title in registry snapshot', () => {
  registerView({
    create() {
      return 'created'
    },
    displayName: 'Testing Display',
    id: 'sample.views.testing',
    name: 'Testing Name',
    title: 'Testing Title',
  })

  deepStrictEqual(getViewRegistrySnapshot(), {
    views: [
      {
        displayName: 'Testing Display',
        icon: undefined,
        id: 'sample.views.testing',
        name: 'Testing Name',
        preferredLocation: 'sideBar',
        title: 'Testing Display',
      },
    ],
  })
})

test('registerView falls back from title for registry displayName', () => {
  registerView({
    create() {
      return 'created'
    },
    id: 'sample.views.testing',
    title: 'Testing Title',
  })

  deepStrictEqual(getViewRegistrySnapshot(), {
    views: [
      {
        displayName: 'Testing Title',
        icon: undefined,
        id: 'sample.views.testing',
        name: undefined,
        preferredLocation: 'sideBar',
        title: 'Testing Title',
      },
    ],
  })
})

test('registerView rejects missing create function', () => {
  throws(() => {
    registerView({ id: 'sample.views.testing' } as unknown as View)
  }, /view sample\.views\.testing is missing create function/)
})

test('registerView rejects duplicate id', () => {
  const view = {
    create() {},
    id: 'sample.views.testing',
  }
  registerView(view)
  throws(() => {
    registerView(view)
  }, /view sample\.views\.testing is already registered/)
})

test('registerView includes preferred preview location in registry snapshot', () => {
  registerView({
    create() {
      return 'created'
    },
    id: 'sample.views.testing',
    preferredLocation: 'preview',
  })

  deepStrictEqual(getViewRegistrySnapshot(), {
    views: [
      {
        displayName: undefined,
        icon: undefined,
        id: 'sample.views.testing',
        name: undefined,
        preferredLocation: 'preview',
        title: undefined,
      },
    ],
  })
})

test('registerView rejects invalid preferred location', () => {
  throws(() => {
    registerView({
      create() {
        return 'created'
      },
      id: 'sample.views.testing',
      preferredLocation: 'panel',
    } as unknown as View)
  }, /view sample\.views\.testing has invalid preferredLocation/)
})

test('registerView registers and disposes view commands', () => {
  const disposable = registerView({
    commands: {
      'sample.increment'(state) {
        return state
      },
    },
    create() {
      return {
        render() {
          return []
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  deepStrictEqual(
    getCommandRegistrySnapshot().commands.map((command) => command.id),
    ['sample.increment'],
  )

  disposable.dispose()
  deepStrictEqual(getCommandRegistrySnapshot().commands, [])
})

test('registerView rejects invalid view commands', () => {
  throws(() => {
    registerView({
      commands: {
        'sample.increment': undefined,
      },
      create() {
        return {
          render() {
            return []
          },
        }
      },
      id: 'sample.views.testing',
      kind: 'virtualDom',
    } as unknown as View)
  }, /view sample\.views\.testing command sample\.increment must be a function/)
})

test('registerView rejects commands for non-virtual-dom views', () => {
  throws(() => {
    registerView({
      commands: {},
      create() {},
      id: 'sample.views.testing',
    })
  }, /view sample\.views\.testing commands require virtualDom kind/)
})

test('registerView includes virtual dom kind in registry snapshot', () => {
  registerView({
    create() {
      return {
        render() {
          return []
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  deepStrictEqual(getViewRegistrySnapshot(), {
    views: [
      {
        displayName: undefined,
        icon: undefined,
        id: 'sample.views.testing',
        kind: 'virtualDom',
        name: undefined,
        preferredLocation: 'sideBar',
        title: undefined,
      },
    ],
  })
})

test('registerView includes event listeners in registry snapshot', () => {
  const eventListeners = [
    {
      name: 'handleDragStart',
      params: ['handleDragStart', 'event.target.name'],
    },
    {
      name: 'handleDrop',
      params: ['handleDrop', 'event.target.name'],
      preventDefault: true,
      trackPointerEvents: ['handlePointerMove', 'handlePointerUp'],
    },
  ]
  registerView({
    create() {
      return {
        render() {
          return []
        },
      }
    },
    eventListeners,
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  deepStrictEqual(getViewRegistrySnapshot(), {
    views: [
      {
        displayName: undefined,
        eventListeners,
        icon: undefined,
        id: 'sample.views.testing',
        kind: 'virtualDom',
        name: undefined,
        preferredLocation: 'sideBar',
        title: undefined,
      },
    ],
  })
})

test('registerView rejects invalid event listeners', () => {
  throws(() => {
    registerView({
      create() {},
      eventListeners: [
        {
          name: 'handleClick',
          params: ['handleClick'],
          preventDefault: 'yes',
        },
      ],
      id: 'sample.views.testing',
      kind: 'virtualDom',
    } as unknown as View)
  }, /view sample\.views\.testing event listener 0 has invalid preventDefault/)
})

test('registerView rejects invalid tracked pointer events', () => {
  throws(() => {
    registerView({
      create() {},
      eventListeners: [
        {
          name: 'handlePointerDown',
          params: ['handlePointerDown'],
          trackPointerEvents: ['handlePointerMove', true],
        },
      ],
      id: 'sample.views.testing',
      kind: 'virtualDom',
    } as unknown as View)
  }, /view sample\.views\.testing event listener 0 has invalid trackPointerEvents/)
})

test('createViewInstance renders initial virtual dom', async () => {
  registerView({
    create(context) {
      return {
        render() {
          return [
            {
              childCount: 0,
              className: 'TestView',
              text: `uid:${context?.uid}`,
              type: 4,
            },
          ] as unknown
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  const result = await createViewInstance('sample.views.testing', 1)
  strictEqual(result.type, 'setDom')
})

test('stateful view stores and renders its initial state', async () => {
  registerView<{ readonly count: number; readonly uid: number }>({
    createInitialState(context) {
      return {
        count: 1,
        uid: context!.uid,
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
    render(state) {
      return [
        {
          childCount: 0,
          text: `count:${state.count}`,
          type: 4,
        },
      ]
    },
  })

  deepStrictEqual(getViewRegistrySnapshot().views[0], {
    displayName: undefined,
    icon: undefined,
    id: 'sample.views.testing',
    kind: 'virtualDom',
    name: undefined,
    preferredLocation: 'sideBar',
    stateful: true,
    title: undefined,
  })
  deepStrictEqual(await createViewInstance('sample.views.testing', 7), {
    dom: [
      {
        childCount: 0,
        text: 'count:1',
        type: 4,
      },
    ],
    type: 'setDom',
  })
  deepStrictEqual(getViewInstanceState(7), { count: 1, uid: 7 })
})

test('stateful view events replace state before rendering', async () => {
  registerView<{ readonly count: number }>({
    createInitialState() {
      return { count: 0 }
    },
    handleEvent(state) {
      return { count: state.count + 1 }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
    render(state) {
      return [{ childCount: 0, text: String(state.count), type: 4 }]
    },
  })
  await createViewInstance('sample.views.testing', 1)

  const result = await dispatchViewEvent(1, { type: 'click' })

  deepStrictEqual(getViewInstanceState(1), { count: 1 })
  strictEqual(result.type, 'setPatches')
})

test('setViewInstanceState replaces state and returns render patches', async () => {
  registerView<{ readonly count: number }>({
    createInitialState() {
      return { count: 0 }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
    render(state) {
      return [{ childCount: 0, text: String(state.count), type: 4 }]
    },
  })
  await createViewInstance('sample.views.testing', 1)

  const result = await setViewInstanceState(1, { count: 2 })

  deepStrictEqual(getViewInstanceState(1), { count: 2 })
  strictEqual(result.type, 'setPatches')
})

test('ViewletStates.set replaces managed state and requests a rerender', async () => {
  const rerenderedUids: number[] = []
  mockRpc = ExtensionManagementWorker.registerMockRpc({
    async 'Extensions.requestViewRerender'(uid: number): Promise<void> {
      rerenderedUids.push(uid)
    },
  })
  registerView<{ readonly count: number }>({
    createInitialState() {
      return { count: 0 }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
    render() {
      return []
    },
  })
  await createViewInstance('sample.views.testing', 1)

  await PublicViewletStates.set(1, { count: 3 })

  deepStrictEqual(PublicViewletStates.get(1), { count: 3 })
  deepStrictEqual(rerenderedUids, [1])
})

test('disposing a stateful view removes its managed state', async () => {
  registerView<{ readonly count: number }>({
    createInitialState() {
      return { count: 0 }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
    render() {
      return []
    },
  })
  await createViewInstance('sample.views.testing', 1)

  await disposeViewInstance(1)

  throws(() => PublicViewletStates.get(1), /view state 1 not found/)
})

test('stateful view command replaces the active state and requests a rerender', async () => {
  const rerenderedUids: number[] = []
  mockRpc = ExtensionManagementWorker.registerMockRpc({
    async 'Extensions.requestViewRerender'(uid: number): Promise<void> {
      rerenderedUids.push(uid)
    },
  })
  registerView<{ readonly count: number }>({
    commands: {
      'sample.increment'(state) {
        return { count: state.count + 1 }
      },
    },
    createInitialState() {
      return { count: 0 }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
    render() {
      return []
    },
  })
  await createViewInstance('sample.views.testing', 1)

  await executeCommand('sample.increment')

  deepStrictEqual(getViewInstanceState(1), { count: 1 })
  deepStrictEqual(rerenderedUids, [1])
})

test('createViewInstance rejects invalid virtual dom', async () => {
  registerView({
    create() {
      return {
        render() {
          return [
            {
              childCount: 0,
              type: -1,
            },
          ] as unknown
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await rejects(createViewInstance('sample.views.testing', 1), /view sample\.views\.testing render result must be valid virtual dom/)
})

const fileNotFoundDom = [
  {
    childCount: 2,
    className: 'Viewlet TextEditorError',
    role: 'alert',
    type: 4,
  },
  {
    childCount: 0,
    className: 'EditorTextIcon EditorTextIconError MaskIcon MaskIconError',
    type: 4,
  },
  {
    childCount: 1,
    className: 'TextEditorErrorMessage',
    type: 4,
  },
  {
    childCount: 0,
    text: "File not found: 'file:///tmp/missing.heapsnapshot'",
    type: 12,
  },
]

test('createViewInstance renders the standard file not found ui for a file-not-found error', async () => {
  registerView({
    create() {
      return {
        render() {
          return {
            subType: 'file-not-found',
            type: 'error',
            uri: 'file:///tmp/missing.heapsnapshot',
          } as const
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  const result = await createViewInstance('sample.views.testing', 1)

  deepStrictEqual(result, {
    dom: fileNotFoundDom,
    type: 'setDom',
  })
})

test('stateful views can render a file-not-found error', async () => {
  registerView({
    createInitialState() {
      return { uri: 'file:///tmp/missing.heapsnapshot' }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
    render(state) {
      return {
        subType: 'file-not-found',
        type: 'error',
        uri: state.uri,
      } as const
    },
  })

  const result = await createViewInstance('sample.views.testing', 1)

  deepStrictEqual(result, {
    dom: fileNotFoundDom,
    type: 'setDom',
  })
})

test('renderViewInstance patches from virtual dom to the file not found ui', async () => {
  let missing = false
  registerView({
    create() {
      return {
        render(): ViewRenderOutput {
          if (missing) {
            return {
              subType: 'file-not-found',
              type: 'error',
              uri: 'file:///tmp/missing.heapsnapshot',
            } as const
          }
          return [
            {
              childCount: 1,
              type: 4,
            },
            {
              childCount: 0,
              text: 'Loading',
              type: 12,
            },
          ]
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })
  await createViewInstance('sample.views.testing', 1)
  missing = true

  const result = await renderViewInstance(1)

  strictEqual(result.type, 'setPatches')
  strictEqual(result.type === 'setPatches' && result.patches.length > 0, true)
})

test('createViewInstance rejects an unsupported render error subType', async () => {
  registerView({
    create() {
      return {
        render() {
          return {
            subType: 'permission-denied',
            type: 'error',
            uri: 'file:///tmp/missing.heapsnapshot',
          } as unknown as readonly []
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await rejects(createViewInstance('sample.views.testing', 1), /view sample\.views\.testing render error has unsupported subType permission-denied/)
})

test('createViewInstance rejects a file-not-found error without uri', async () => {
  registerView({
    create() {
      return {
        render() {
          return {
            subType: 'file-not-found',
            type: 'error',
          } as unknown as readonly []
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await rejects(createViewInstance('sample.views.testing', 1), /view sample\.views\.testing file-not-found error is missing uri/)
})

test('createViewInstance passes requestRerender in context', async () => {
  let requestRerender: (() => Promise<void>) | undefined
  const invocations: unknown[] = []
  mockRpc = ExtensionManagementWorker.registerMockRpc({
    async 'Extensions.requestViewRerender'(uid: number): Promise<void> {
      invocations.push(uid)
    },
  })
  registerView({
    create(context) {
      requestRerender = context?.requestRerender
      return {
        render() {
          return []
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)
  await requestRerender?.()

  deepStrictEqual(invocations, [1])
})

test('createViewInstance passes showContextMenu in context', async () => {
  let showContextMenu: ((menuId: string, x: number, y: number) => Promise<void>) | undefined
  const invocations: unknown[] = []
  mockRpc = ExtensionManagementWorker.registerMockRpc({
    async 'Extensions.showViewContextMenu'(uid: number, viewId: string, menuId: string, x: number, y: number): Promise<void> {
      invocations.push([uid, viewId, menuId, x, y])
    },
  })
  registerView({
    create(context) {
      showContextMenu = context?.showContextMenu
      return {
        render() {
          return []
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)
  await showContextMenu?.('sample.menu', 10, 20)

  deepStrictEqual(invocations, [[1, 'sample.views.testing', 'sample.menu', 10, 20]])
})

test('view command updates the active instance and requests a rerender', async () => {
  const rerenderedUids: number[] = []
  const values: number[] = []
  mockRpc = ExtensionManagementWorker.registerMockRpc({
    async 'Extensions.requestViewRerender'(uid: number): Promise<void> {
      rerenderedUids.push(uid)
    },
  })
  registerView<CounterViewInstance>({
    commands: {
      'sample.increment'(state, amount: number) {
        values.push(state.value)
        return {
          ...state,
          value: state.value + amount,
        }
      },
    },
    create() {
      return {
        render() {
          return []
        },
        value: 0,
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)
  await executeCommand('sample.increment', 2)
  await executeCommand('sample.increment', 3)

  deepStrictEqual(values, [0, 2])
  deepStrictEqual(rerenderedUids, [1, 1])
})

test('view command targets the most recently used instance', async () => {
  const executedUids: number[] = []
  mockRpc = ExtensionManagementWorker.registerMockRpc({
    async 'Extensions.requestViewRerender'(): Promise<void> {},
  })
  registerView<UidViewInstance>({
    commands: {
      'sample.run'(state) {
        executedUids.push(state.uid)
        return state
      },
    },
    create(context) {
      return {
        render() {
          return []
        },
        uid: context!.uid,
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)
  await createViewInstance('sample.views.testing', 2)
  await executeCommand('sample.run')
  await dispatchViewEvent(1, { type: 'focus' })
  await executeCommand('sample.run')

  deepStrictEqual(executedUids, [2, 1])
})

test('view command falls back to the previous instance after disposal', async () => {
  const executedUids: number[] = []
  mockRpc = ExtensionManagementWorker.registerMockRpc({
    async 'Extensions.requestViewRerender'(): Promise<void> {},
  })
  registerView<UidViewInstance>({
    commands: {
      'sample.run'(state) {
        executedUids.push(state.uid)
        return state
      },
    },
    create(context) {
      return {
        render() {
          return []
        },
        uid: context!.uid,
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)
  await createViewInstance('sample.views.testing', 2)
  await disposeViewInstance(2)
  await executeCommand('sample.run')

  deepStrictEqual(executedUids, [1])
})

test('view command is a no-op when no instance exists', async () => {
  registerView({
    commands: {
      'sample.run'(state) {
        return state
      },
    },
    create() {
      return {
        render() {
          return []
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  strictEqual(await executeCommand('sample.run'), undefined)
})

test('view command rejects an invalid state result', async () => {
  registerView({
    commands: {
      'sample.run'() {
        return undefined
      },
    },
    create() {
      return {
        render() {
          return []
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)
  await rejects(executeCommand('sample.run'), /view sample\.views\.testing did not return a view instance/)
})

test('dispatchViewEvent returns patches after handling event', async () => {
  let value = ''
  registerView({
    create() {
      return {
        handleEvent(event: unknown) {
          const { value: eventValue } = event as { readonly value: string }
          strictEqual(typeof eventValue, 'string')
          value = eventValue
        },
        render() {
          return [
            {
              childCount: 0,
              text: value,
              type: 4,
            },
          ] as unknown
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)
  const result = await dispatchViewEvent(1, {
    type: 'input',
    value: 'abc',
  })

  strictEqual(result.type, 'setPatches')
})

test('dispatchViewEvent invokes a direct event handler', async () => {
  let value = ''
  registerView({
    create() {
      return {
        handleInput(name: string, inputValue: string) {
          value = `${name}:${inputValue}`
        },
        render() {
          return [
            {
              childCount: 0,
              text: value,
              type: 4,
            },
          ] as unknown
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)
  const result = await dispatchViewEvent(1, {
    args: ['title', 'abc'],
    handler: 'handleInput',
    type: 'command',
  })

  strictEqual(result.type, 'setPatches')
  strictEqual(value, 'title:abc')
})

test('dispatchViewEvent rejects a missing direct event handler', async () => {
  registerView({
    create() {
      return {
        render() {
          return []
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)
  await rejects(
    dispatchViewEvent(1, {
      handler: 'handleInput',
      type: 'command',
    }),
    /view event handler handleInput is not a function/,
  )
})

test('renderViewInstance returns patches after state changes', async () => {
  let value = ''
  registerView({
    create() {
      return {
        render() {
          return [
            {
              childCount: 0,
              text: value,
              type: 4,
            },
          ] as unknown
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)
  value = 'abc'
  const result = await renderViewInstance(1)

  strictEqual(result.type, 'setPatches')
})

test('renderViewInstance rejects invalid virtual dom before diffing', async () => {
  let childCount = 0
  registerView({
    create() {
      return {
        render() {
          return [
            {
              childCount,
              type: 4,
            },
          ] as unknown
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)
  childCount = 1

  await rejects(renderViewInstance(1), /view sample\.views\.testing render result must be valid virtual dom/)
})

test('getCss is included after every view render', async () => {
  let width = 360
  registerView({
    create() {
      return {
        getCss() {
          return `.Detail { --DetailWidth: ${width}px; }`
        },
        handleEvent() {
          width = 400
        },
        render() {
          return []
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  deepStrictEqual(await createViewInstance('sample.views.testing', 1), {
    css: '.Detail { --DetailWidth: 360px; }',
    dom: [],
    type: 'setDom',
  })
  deepStrictEqual(await dispatchViewEvent(1, { type: 'pointermove' }), {
    css: '.Detail { --DetailWidth: 400px; }',
    patches: [],
    type: 'setPatches',
  })
  deepStrictEqual(await renderViewInstance(1), {
    css: '.Detail { --DetailWidth: 400px; }',
    patches: [],
    type: 'setPatches',
  })
})

test('getCss rejects non-string results', async () => {
  registerView({
    create() {
      return {
        getCss() {
          return 42
        },
        render() {
          return []
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await rejects(createViewInstance('sample.views.testing', 1), /view getCss result must be a string/)
})

test('renderStatusBarItems contributes items after every view render and removes them on dispose', async () => {
  mockRpc = ExtensionManagementWorker.registerMockRpc({
    async 'StatusBar.handleChange'(): Promise<void> {},
  })
  let dimensions = '640x480'
  registerView({
    create() {
      return {
        handleEvent() {
          dimensions = '800x600'
        },
        render() {
          return []
        },
        renderStatusBarItems() {
          return [
            {
              ariaLabel: 'Image dimensions',
              name: 'image-dimensions',
              text: dimensions,
              title: 'Image dimensions',
            },
            {
              name: 'image-size',
              text: '42 KB',
            },
          ]
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)
  deepStrictEqual(getStatusBarItems(), [
    {
      ariaLabel: 'Image dimensions',
      name: 'image-dimensions',
      text: '640x480',
      title: 'Image dimensions',
    },
    {
      name: 'image-size',
      text: '42 KB',
    },
  ])

  await dispatchViewEvent(1, { type: 'load' })
  strictEqual(getStatusBarItems()[0]?.text, '800x600')

  await renderViewInstance(1)
  strictEqual(getStatusBarItems()[0]?.text, '800x600')

  await disposeViewInstance(1)
  deepStrictEqual(getStatusBarItems(), [])
})

test('renderStatusBarItems supports async results', async () => {
  mockRpc = ExtensionManagementWorker.registerMockRpc({
    async 'StatusBar.handleChange'(): Promise<void> {},
  })
  registerView({
    create() {
      return {
        render() {
          return []
        },
        async renderStatusBarItems() {
          return [{ name: 'async-status', text: 'Ready' }]
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)

  deepStrictEqual(getStatusBarItems(), [{ name: 'async-status', text: 'Ready' }])
  await disposeViewInstance(1)
})

test('disposeViewInstance waits for view status bar items to be removed from the host', async () => {
  const { promise: removalPromise, resolve: resolveRemoval } = Promise.withResolvers<void>()
  let statusBarChangeCount = 0
  mockRpc = ExtensionManagementWorker.registerMockRpc({
    async 'StatusBar.handleChange'(): Promise<void> {
      statusBarChangeCount++
      if (statusBarChangeCount > 1) {
        await removalPromise
      }
    },
  })
  registerView({
    create() {
      return {
        render() {
          return []
        },
        renderStatusBarItems() {
          return [{ name: 'image-size', text: '42 KB' }]
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)
  let disposed = false
  const disposePromise = disposeViewInstance(1).then(() => {
    disposed = true
  })
  await Promise.resolve()

  strictEqual(statusBarChangeCount, 2)
  strictEqual(disposed, false)

  resolveRemoval()
  await disposePromise
  strictEqual(disposed, true)
})

test('renderStatusBarItems only contributes items from the active view instance', async () => {
  mockRpc = ExtensionManagementWorker.registerMockRpc({
    async 'StatusBar.handleChange'(): Promise<void> {},
  })
  registerView({
    create(context) {
      return {
        render() {
          return []
        },
        renderStatusBarItems() {
          return [{ name: 'image-dimensions', text: `${context?.uid}x${context?.uid}` }]
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)
  await createViewInstance('sample.views.testing', 2)

  deepStrictEqual(getStatusBarItems(), [{ name: 'image-dimensions', text: '2x2' }])

  await setViewInstanceActive(2, false)
  deepStrictEqual(getStatusBarItems(), [])

  await setViewInstanceActive(1, true)
  deepStrictEqual(getStatusBarItems(), [{ name: 'image-dimensions', text: '1x1' }])

  await setViewInstanceActive(1, false)
  await renderViewInstance(1)
  deepStrictEqual(getStatusBarItems(), [])

  await setViewInstanceActive(1, true)
  deepStrictEqual(getStatusBarItems(), [{ name: 'image-dimensions', text: '1x1' }])

  await disposeViewInstance(1)
  deepStrictEqual(getStatusBarItems(), [{ name: 'image-dimensions', text: '2x2' }])

  await disposeViewInstance(2)
  deepStrictEqual(getStatusBarItems(), [])
})

test('setViewInstanceActive rejects invalid state', async () => {
  registerView({
    create() {
      return {
        render() {
          return []
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })
  await createViewInstance('sample.views.testing', 1)

  await rejects(setViewInstanceActive(1, 'yes' as unknown as boolean), /view instance active state must be a boolean/)
})

test('renderStatusBarItems propagates extension errors', async () => {
  registerView({
    create() {
      return {
        render() {
          return []
        },
        renderStatusBarItems() {
          throw new Error('status render failed')
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await rejects(createViewInstance('sample.views.testing', 1), /status render failed/)
  deepStrictEqual(getStatusBarItems(), [])
})

test('renderStatusBarItems rejects non-array results', async () => {
  registerView({
    create() {
      return {
        render() {
          return []
        },
        renderStatusBarItems() {
          return {}
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await rejects(createViewInstance('sample.views.testing', 1), /view renderStatusBarItems result must be an array/)
  deepStrictEqual(getStatusBarItems(), [])
})

test('renderStatusBarItems rejects non-object items', async () => {
  registerView({
    create() {
      return {
        render() {
          return []
        },
        renderStatusBarItems() {
          return ['invalid'] as unknown
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await rejects(createViewInstance('sample.views.testing', 1), /view status bar item 0 must be an object/)
  deepStrictEqual(getStatusBarItems(), [])
})

for (const property of ['ariaLabel', 'icon', 'name', 'onClick', 'text', 'title'] as const) {
  test(`renderStatusBarItems rejects invalid ${property}`, async () => {
    registerView({
      create() {
        return {
          render() {
            return []
          },
          renderStatusBarItems() {
            return [{ [property]: 42 }] as unknown
          },
        }
      },
      id: 'sample.views.testing',
      kind: 'virtualDom',
    })

    await rejects(createViewInstance('sample.views.testing', 1), new RegExp(`view status bar item 0 has invalid ${property}`))
    deepStrictEqual(getStatusBarItems(), [])
  })
}

test('renderStatusBarItems rejects invalid spinning', async () => {
  registerView({
    create() {
      return {
        render() {
          return []
        },
        renderStatusBarItems() {
          return [{ spinning: 'yes' }] as unknown
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await rejects(createViewInstance('sample.views.testing', 1), /view status bar item 0 has invalid spinning/)
  deepStrictEqual(getStatusBarItems(), [])
})

test('disposeViewInstance removes view status bar items when extension disposal throws', async () => {
  mockRpc = ExtensionManagementWorker.registerMockRpc({
    async 'StatusBar.handleChange'(): Promise<void> {},
  })
  registerView({
    create() {
      return {
        dispose() {
          throw new Error('dispose failed')
        },
        render() {
          return []
        },
        renderStatusBarItems() {
          return [{ name: 'status', text: 'Ready' }]
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)
  await rejects(disposeViewInstance(1), /dispose failed/)

  deepStrictEqual(getStatusBarItems(), [])
  await rejects(renderViewInstance(1), /view instance 1 not found/)
})

test('view context changes are reported after lifecycle updates', async () => {
  const invocations: unknown[] = []
  mockRpc = ExtensionManagementWorker.registerMockRpc({
    async 'Extensions.handleViewContextChange'(uid: number, viewId: string, context: Readonly<Record<string, boolean>>): Promise<void> {
      invocations.push([uid, viewId, context])
    },
  })
  let focused = true
  registerView({
    create() {
      return {
        getContext() {
          return focused ? { 'sample.focus': true } : {}
        },
        handleEvent() {
          focused = false
        },
        render() {
          return []
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)
  await renderViewInstance(1)
  await dispatchViewEvent(1, { type: 'blur' })
  await disposeViewInstance(1)

  deepStrictEqual(invocations, [
    [1, 'sample.views.testing', { 'sample.focus': true }],
    [1, 'sample.views.testing', {}],
  ])
})

test('renderTitle is included after lifecycle updates', async () => {
  let title = 'Testing'
  registerView({
    create() {
      return {
        handleEvent() {
          title = 'Testing: Updated'
        },
        render() {
          return []
        },
        renderTitle() {
          return title
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  deepStrictEqual(await createViewInstance('sample.views.testing', 1), {
    dom: [],
    title: 'Testing',
    type: 'setDom',
  })
  deepStrictEqual(await dispatchViewEvent(1, { type: 'click' }), {
    patches: [],
    title: 'Testing: Updated',
    type: 'setPatches',
  })
  deepStrictEqual(await renderViewInstance(1), {
    patches: [],
    title: 'Testing: Updated',
    type: 'setPatches',
  })
})

test('renderTitle rejects non-string results', async () => {
  registerView({
    create() {
      return {
        render() {
          return []
        },
        renderTitle() {
          return 42
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await rejects(createViewInstance('sample.views.testing', 1), /view renderTitle result must be a string/)
})

test('renderFocus is included after context changes', async () => {
  const contextInvocations: unknown[] = []
  const focusInvocations: unknown[] = []
  mockRpc = ExtensionManagementWorker.registerMockRpc({
    async 'Extensions.handleViewContextChange'(uid: number, viewId: string, context: Readonly<Record<string, boolean>>): Promise<void> {
      contextInvocations.push([uid, viewId, context])
    },
  })
  let focused = true
  registerView({
    create() {
      return {
        getContext() {
          return focused ? { 'sample.focus': true } : { 'sample.nextFocus': true }
        },
        handleEvent() {
          focused = false
        },
        render() {
          return []
        },
        renderFocus(oldContext: Readonly<Record<string, boolean>>, newContext: Readonly<Record<string, boolean>>) {
          focusInvocations.push([oldContext, newContext])
          if (newContext['sample.focus']) {
            return '[name="first"]'
          }
          return '[name="next"]'
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  deepStrictEqual(await createViewInstance('sample.views.testing', 1), {
    dom: [],
    focusSelector: '[name="first"]',
    type: 'setDom',
  })
  deepStrictEqual(await renderViewInstance(1), {
    patches: [],
    type: 'setPatches',
  })
  deepStrictEqual(await dispatchViewEvent(1, { type: 'click' }), {
    focusSelector: '[name="next"]',
    patches: [],
    type: 'setPatches',
  })

  deepStrictEqual(contextInvocations, [
    [1, 'sample.views.testing', { 'sample.focus': true }],
    [1, 'sample.views.testing', { 'sample.nextFocus': true }],
  ])
  deepStrictEqual(focusInvocations, [
    [{}, { 'sample.focus': true }],
    [{ 'sample.focus': true }, { 'sample.nextFocus': true }],
  ])
})

test('renderFocus empty selector is omitted', async () => {
  mockRpc = ExtensionManagementWorker.registerMockRpc({
    async 'Extensions.handleViewContextChange'(): Promise<void> {},
  })
  registerView({
    create() {
      return {
        getContext() {
          return { 'sample.focus': true }
        },
        render() {
          return []
        },
        renderFocus() {
          return ''
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  deepStrictEqual(await createViewInstance('sample.views.testing', 1), {
    dom: [],
    type: 'setDom',
  })
})

test('renderFocus rejects non-string results', async () => {
  mockRpc = ExtensionManagementWorker.registerMockRpc({
    async 'Extensions.handleViewContextChange'(): Promise<void> {},
  })
  registerView({
    create() {
      return {
        getContext() {
          return { 'sample.focus': true }
        },
        render() {
          return []
        },
        renderFocus() {
          return 42
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await rejects(createViewInstance('sample.views.testing', 1), /view renderFocus result must be a string/)
})

test('renderSelections is included after every view render', async () => {
  let selectionStart = 0
  registerView({
    create() {
      return {
        handleEvent() {
          selectionStart = 1
        },
        render() {
          return []
        },
        renderSelections() {
          return [
            {
              end: 4,
              name: 'title',
              start: selectionStart,
            },
          ]
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  deepStrictEqual(await createViewInstance('sample.views.testing', 1), {
    dom: [],
    selections: [{ end: 4, name: 'title', start: 0 }],
    type: 'setDom',
  })
  deepStrictEqual(await dispatchViewEvent(1, { type: 'focus' }), {
    patches: [],
    selections: [{ end: 4, name: 'title', start: 1 }],
    type: 'setPatches',
  })
  deepStrictEqual(await renderViewInstance(1), {
    patches: [],
    selections: [{ end: 4, name: 'title', start: 1 }],
    type: 'setPatches',
  })
})

test('renderSelections empty result is omitted', async () => {
  registerView({
    create() {
      return {
        render() {
          return []
        },
        renderSelections() {
          return []
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  deepStrictEqual(await createViewInstance('sample.views.testing', 1), {
    dom: [],
    type: 'setDom',
  })
})

test('renderSelections rejects invalid results', async () => {
  registerView({
    create() {
      return {
        render() {
          return []
        },
        renderSelections() {
          return [{ end: 4, name: '', start: 0 }]
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await rejects(createViewInstance('sample.views.testing', 1), /view selection 0 is missing name/)
})

test('renderScrollPosition is included after every view render', async () => {
  let scrollTop = 100
  registerView({
    create() {
      return {
        handleEvent() {
          scrollTop = 200
        },
        render() {
          return []
        },
        renderScrollPosition() {
          return ['.Messages', scrollTop] as const
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  deepStrictEqual(await createViewInstance('sample.views.testing', 1), {
    dom: [],
    scrollPosition: ['.Messages', 100],
    type: 'setDom',
  })
  deepStrictEqual(await dispatchViewEvent(1, { type: 'click' }), {
    patches: [],
    scrollPosition: ['.Messages', 200],
    type: 'setPatches',
  })
  deepStrictEqual(await renderViewInstance(1), {
    patches: [],
    scrollPosition: ['.Messages', 200],
    type: 'setPatches',
  })
})

test('renderScrollPosition empty result is omitted', async () => {
  registerView({
    create() {
      return {
        render() {
          return []
        },
        renderScrollPosition() {
          return [] as const
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  deepStrictEqual(await createViewInstance('sample.views.testing', 1), {
    dom: [],
    type: 'setDom',
  })
})

test('renderScrollPosition rejects invalid results', async () => {
  registerView({
    create() {
      return {
        render() {
          return []
        },
        renderScrollPosition() {
          return ['.Messages'] as unknown
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await rejects(createViewInstance('sample.views.testing', 1), /view scroll position must contain a selector and scroll top/)
})

test('saveViewInstanceState returns instance state', async () => {
  registerView({
    create() {
      return {
        render() {
          return []
        },
        saveState() {
          return {
            value: 'abc',
          }
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)
  deepStrictEqual(await saveViewInstanceState(1), {
    value: 'abc',
  })
})

test('getViewMenuEntries returns normalized menu entries', async () => {
  registerView({
    create() {
      return {
        getMenuEntries(menuId: string) {
          return [
            {
              args: ['card-1'],
              command: 'sample.open',
              id: menuId,
              label: 'Open',
            },
          ]
        },
        render() {
          return []
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)

  deepStrictEqual(await getViewMenuEntries(1, 'sample.card'), [
    {
      args: ['card-1'],
      command: 'sample.open',
      flags: 0,
      id: 'sample.card',
      label: 'Open',
    },
  ])
})

test('getViewMenuEntries returns empty array when instance has no menu provider', async () => {
  registerView({
    create() {
      return {
        render() {
          return []
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)

  deepStrictEqual(await getViewMenuEntries(1, 'sample.card'), [])
})

test('getViewMenuEntries rejects invalid menu entries', async () => {
  registerView({
    create() {
      return {
        getMenuEntries() {
          return [
            {
              command: 'sample.open',
              id: 'open',
            },
          ] as unknown
        },
        render() {
          return []
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)

  await rejects(async () => getViewMenuEntries(1, 'sample.card'), /menu entry 0 is missing label/)
})

test('getViewActions returns normalized view actions', async () => {
  registerView({
    create() {
      return {
        render() {
          return []
        },
        renderActions() {
          return [
            {
              command: 'sample.refresh',
              icon: 'Refresh',
              title: 'Refresh',
            },
          ]
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)

  deepStrictEqual(await getViewActions(1), [
    {
      command: 'sample.refresh',
      icon: 'Refresh',
      title: 'Refresh',
    },
  ])
})

test('getViewActions returns empty array when instance has no action renderer', async () => {
  registerView({
    create() {
      return {
        render() {
          return []
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)

  deepStrictEqual(await getViewActions(1), [])
})

test('getViewActions rejects invalid action result', async () => {
  registerView({
    create() {
      return {
        render() {
          return []
        },
        renderActions() {
          return [
            {
              command: 'sample.refresh',
              title: 'Refresh',
            },
          ] as unknown
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)

  await rejects(async () => getViewActions(1), /view action 0 is missing icon/)
})

test('getViewActionsDom returns custom action dom', async () => {
  registerView({
    create() {
      return {
        render() {
          return []
        },
        renderActionsDom() {
          return [
            {
              childCount: 0,
              className: 'CustomAction',
              type: 1,
            },
          ]
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)

  deepStrictEqual(getViewActionsDom(1), [
    {
      childCount: 0,
      className: 'CustomAction',
      type: 1,
    },
  ])
})

test('getViewActionsDom returns undefined when instance has no custom action renderer', async () => {
  registerView({
    create() {
      return {
        render() {
          return []
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)

  strictEqual(getViewActionsDom(1), undefined)
})

test('getViewActionsDom rejects invalid dom result', async () => {
  registerView({
    create() {
      return {
        render() {
          return []
        },
        renderActionsDom() {
          return undefined
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)

  throws(() => getViewActionsDom(1), /view renderActionsDom result must be an array/)
})

test('disposeViewInstance disposes and removes instance', async () => {
  let disposed = false
  registerView({
    create() {
      return {
        dispose() {
          disposed = true
        },
        render() {
          return []
        },
      }
    },
    id: 'sample.views.testing',
    kind: 'virtualDom',
  })

  await createViewInstance('sample.views.testing', 1)
  await disposeViewInstance(1)

  strictEqual(disposed, true)
  await rejects(async () => dispatchViewEvent(1, { type: 'click' }), /view instance 1 not found/)
})

interface ComponentStateInstance extends VirtualDomViewInstance {
  readonly state: { count: number }
}

test('instance views expose current state and apply edits to the selected instance', async () => {
  registerView<ComponentStateInstance, { count: number }>({
    create() {
      const state = { count: 1 }
      return {
        handleEvent() {
          state.count++
        },
        render() {
          return [{ childCount: 0, text: String(state.count), type: 4 }]
        },
        state,
      }
    },
    async getComponentState(instance) {
      return instance.state
    },
    id: 'sample.views.instance-state',
    kind: 'virtualDom',
    async setComponentState(instance, state) {
      Object.assign(instance.state, state)
    },
  })
  strictEqual(getViewRegistrySnapshot().views[0].stateful, true)
  await createViewInstance('sample.views.instance-state', 1)
  await createViewInstance('sample.views.instance-state', 2)
  await dispatchViewEvent(1, { type: 'click' })
  deepStrictEqual(await getViewInstanceState(1), { count: 2 })

  const result = await setViewInstanceState(1, { count: 5 })
  strictEqual(result.type, 'setPatches')
  deepStrictEqual(await getViewInstanceState(1), { count: 5 })
  deepStrictEqual(await getViewInstanceState(2), { count: 1 })
  await dispatchViewEvent(1, { type: 'click' })
  deepStrictEqual(await getViewInstanceState(1), { count: 6 })
  await rejects(setViewInstanceState(1, []), /state must be an object/)
  await disposeViewInstance(1)
  throws(() => getViewInstanceState(1))
})

test('instance state edits restore a snapshot after a failed render', async () => {
  registerView<ComponentStateInstance, { count: number }>({
    create() {
      const state = { count: 1 }
      return {
        render() {
          if (state.count < 0) {
            throw new Error('invalid count')
          }
          return [{ childCount: 0, text: String(state.count), type: 4 }]
        },
        state,
      }
    },
    getComponentState(instance) {
      return instance.state
    },
    id: 'sample.views.instance-state',
    kind: 'virtualDom',
    setComponentState(instance, state) {
      Object.assign(instance.state, state)
    },
  })
  await createViewInstance('sample.views.instance-state', 1)
  await rejects(setViewInstanceState(1, { count: -1 }), /invalid count/)
  deepStrictEqual(getViewInstanceState(1), { count: 1 })
})

test('instance views must supply both component state accessors', () => {
  const create = () => ({ render: () => [] })
  throws(
    () => registerView({ create, getComponentState: () => ({}), id: 'sample.views.read-only', kind: 'virtualDom' }),
    /component state requires getComponentState and setComponentState/,
  )
  throws(
    () => registerView({ create, id: 'sample.views.write-only', kind: 'virtualDom', setComponentState() {} }),
    /component state requires getComponentState and setComponentState/,
  )
})

test('document views report dirty state and save committed edits through the event dispatcher', async () => {
  let modified = false
  let persisted = ''
  registerView({
    create: () => ({
      handleEvent() {
        modified = true
      },
      isDirty: () => modified,
      render: () => [],
      async save() {
        persisted = 'edited'
        modified = false
      },
    }),
    id: 'document',
    kind: 'virtualDom',
  })
  const result1 = await createViewInstance('document', 1)
  strictEqual(result1.modified, false)
  const result2 = await dispatchViewEvent(1, { type: 'input' })
  strictEqual(result2.modified, true)
  strictEqual(persisted, '')
  const result3 = await dispatchViewEvent(1, { handler: 'save', type: 'command' })
  strictEqual(result3.modified, false)
  strictEqual(persisted, 'edited')
})

test('failed document saves reject and retain dirty state', async () => {
  registerView({
    create: () => ({
      isDirty: () => true,
      render: () => [],
      async save() {
        throw new Error('disk full')
      },
    }),
    id: 'document',
    kind: 'virtualDom',
  })
  await createViewInstance('document', 1)
  await rejects(dispatchViewEvent(1, { handler: 'save', type: 'command' }), /disk full/)
  const result4 = await renderViewInstance(1)
  strictEqual(result4.modified, true)
})

test('stateful document views expose save and dirty state', async () => {
  registerView({
    createInitialState: () => ({ modified: true }),
    id: 'document',
    isDirty: (state) => state.modified,
    kind: 'virtualDom',
    render: () => [],
    save: async (state) => ({ ...state, modified: false }),
  })
  const result5 = await createViewInstance('document', 1)
  strictEqual(result5.modified, true)
  const result6 = await dispatchViewEvent(1, { handler: 'save', type: 'command' })
  strictEqual(result6.modified, false)
})

test('invalid dirty state is rejected', async () => {
  registerView({
    create: () => ({ isDirty: () => 'yes', render: () => [] }),
    id: 'document',
    kind: 'virtualDom',
  })
  await rejects(createViewInstance('document', 1), /view isDirty result must be a boolean/)
})

test('workbench layout travels with initial DOM and event patches', async () => {
  let enabled = false
  registerView({
    create() {
      return {
        handleEvent() {
          enabled = !enabled
        },
        render() {
          return [{ childCount: 0, text: enabled ? 'AI-native' : 'IDE', type: 4 }]
        },
        renderWorkbenchLayout() {
          return enabled ? 'ai-native' : 'ide'
        },
      }
    },
    id: 'sample.views.layout',
    kind: 'virtualDom',
  })
  const initial = await createViewInstance('sample.views.layout', 1)
  strictEqual(initial.type, 'setDom')
  strictEqual(initial.workbenchLayout, 'ide')
  const entered = await dispatchViewEvent(1, { type: 'click' })
  strictEqual(entered.type, 'setPatches')
  strictEqual(entered.workbenchLayout, 'ai-native')
  const exited = await dispatchViewEvent(1, { type: 'click' })
  strictEqual(exited.workbenchLayout, 'ide')
})

test('stateful views render layout from the current state', async () => {
  registerView({
    createInitialState() {
      return { enabled: false }
    },
    handleEvent(state) {
      return { enabled: !state.enabled }
    },
    id: 'sample.views.layout',
    kind: 'virtualDom',
    render() {
      return []
    },
    renderWorkbenchLayout(state) {
      return state.enabled ? 'ai-native' : undefined
    },
  })
  const initial = await createViewInstance('sample.views.layout', 1)
  strictEqual('workbenchLayout' in initial, false)
  const entered = await dispatchViewEvent(1, { type: 'click' })
  strictEqual(entered.workbenchLayout, 'ai-native')
  const exited = await dispatchViewEvent(1, { type: 'click' })
  strictEqual(exited.workbenchLayout, undefined)
})

test('invalid workbench layout metadata is rejected', async () => {
  registerView({
    create() {
      return {
        render() {
          return []
        },
        renderWorkbenchLayout() {
          return 'invalid'
        },
      } as unknown as VirtualDomViewInstance
    },
    id: 'sample.views.layout',
    kind: 'virtualDom',
  })
  await rejects(createViewInstance('sample.views.layout', 1), /view renderWorkbenchLayout result must be ide, ai-native or undefined/)
})
