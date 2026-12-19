import type { VirtualDomNode } from '@lvce-editor/virtual-dom-worker'
import type { StatusBarItem } from '../StatusBarItem/StatusBarItem.ts'
import type { ViewError } from '../ViewError/ViewError.ts'

export type ViewKind = 'virtualDom'

/**
Virtual dom, or a standard error that the editor renders with its built-in error ui.
*/
export type ViewRenderOutput = readonly VirtualDomNode[] | ViewError

export type ViewPreferredLocation = 'preview' | 'sideBar'

/**
Layout requested by a sidebar view as part of its visual update.
*/
export type ViewWorkbenchLayout = 'ide' | 'ai-native'

export interface ViewContext {
  readonly requestRerender: () => Promise<void>
  readonly showContextMenu: (menuId: string, x: number, y: number) => Promise<void>
  readonly state?: unknown
  readonly uid: number
  readonly viewId: string
}

export interface ViewEvent {
  readonly args?: readonly unknown[]
  readonly handler?: string
  readonly name?: string
  readonly type: string
  readonly value?: unknown
  readonly x?: number
  readonly y?: number
}

export interface MenuEntry {
  readonly args?: readonly unknown[]
  readonly command: string
  readonly flags?: number
  readonly id: string
  readonly label: string
}

export interface ViewAction {
  readonly command: string
  readonly icon: string
  readonly title: string
}

export interface ViewSelection {
  readonly end: number
  readonly name: string
  readonly start: number
}

export type ViewScrollPosition = readonly [selector: string, scrollTop: number]

export interface DomEventListener {
  readonly capture?: boolean
  readonly name: string | number
  readonly params: readonly string[]
  readonly passive?: boolean
  readonly preventDefault?: boolean
  readonly stopPropagation?: boolean
  readonly trackPointerEvents?: readonly (string | number)[]
}

export interface VirtualDomViewInstance {
  readonly dispose?: () => unknown
  readonly getContext?: () => Readonly<Record<string, boolean>>
  readonly getCss?: () => string | Promise<string>
  readonly getMenuEntries?: (menuId: string) => readonly MenuEntry[] | Promise<readonly MenuEntry[]>
  readonly handleEvent?: (event: ViewEvent) => unknown
  /**
  Whether this document has edits that have not been saved.
  */
  readonly isDirty?: () => boolean
  readonly render: () => ViewRenderOutput | Promise<ViewRenderOutput>
  readonly renderActions?: () => readonly ViewAction[] | Promise<readonly ViewAction[]>
  readonly renderActionsDom?: () => readonly VirtualDomNode[]
  readonly renderFocus?: (oldContext: Readonly<Record<string, boolean>>, newContext: Readonly<Record<string, boolean>>) => string | Promise<string>
  readonly renderScrollPosition?: () => readonly [] | ViewScrollPosition | Promise<readonly [] | ViewScrollPosition>
  readonly renderSelections?: () => readonly ViewSelection[] | Promise<readonly ViewSelection[]>
  readonly renderStatusBarItems?: () => readonly StatusBarItem[] | Promise<readonly StatusBarItem[]>
  readonly renderTitle?: () => string | Promise<string>
  /**
  Commit the owning sidebar layout together with this render. Undefined leaves it unchanged.
  */
  readonly renderWorkbenchLayout?: () => ViewWorkbenchLayout | undefined | Promise<ViewWorkbenchLayout | undefined>
  /**
  Persist committed edits. Reject on failure and retain dirty state until persistence succeeds.
  */
  readonly save?: () => void | Promise<void>
  readonly saveState?: () => unknown
}

export type ViewCommand<State = VirtualDomViewInstance, Args extends readonly unknown[] = never[]> = (
  state: State,
  ...args: Args
) => State | Promise<State>

interface ViewBase<State> {
  readonly commands?: Readonly<Record<string, ViewCommand<State>>>
  readonly displayName?: string
  readonly eventListeners?: readonly DomEventListener[]
  readonly icon?: string
  readonly id: string
  readonly kind?: ViewKind
  readonly name?: string
  readonly preferredLocation?: ViewPreferredLocation
  readonly title?: string
}

export interface InstanceView<State = unknown, ComponentState = unknown> extends ViewBase<State> {
  readonly create: (context?: ViewContext) => State | Promise<State>
  readonly createInitialState?: never
  readonly getComponentState?: (instance: State) => ComponentState | Promise<ComponentState>
  readonly setComponentState?: (instance: State, state: ComponentState) => void | Promise<void>
}

export interface StatefulView<State = unknown> extends ViewBase<State> {
  readonly create?: never
  readonly createInitialState: (context?: ViewContext) => State | Promise<State>
  readonly dispose?: (state: State) => unknown
  readonly getContext?: (state: State) => Readonly<Record<string, boolean>>
  readonly getCss?: (state: State) => string | Promise<string>
  readonly getMenuEntries?: (state: State, menuId: string) => readonly MenuEntry[] | Promise<readonly MenuEntry[]>
  readonly handleEvent?: (state: State, event: ViewEvent) => State | Promise<State>
  readonly isDirty?: (state: State) => boolean
  readonly render: (state: State) => ViewRenderOutput | Promise<ViewRenderOutput>
  readonly renderActions?: (state: State) => readonly ViewAction[] | Promise<readonly ViewAction[]>
  readonly renderActionsDom?: (state: State) => readonly VirtualDomNode[]
  readonly renderFocus?: (
    state: State,
    oldContext: Readonly<Record<string, boolean>>,
    newContext: Readonly<Record<string, boolean>>,
  ) => string | Promise<string>
  readonly renderScrollPosition?: (state: State) => readonly [] | ViewScrollPosition | Promise<readonly [] | ViewScrollPosition>
  readonly renderSelections?: (state: State) => readonly ViewSelection[] | Promise<readonly ViewSelection[]>
  readonly renderStatusBarItems?: (state: State) => readonly StatusBarItem[] | Promise<readonly StatusBarItem[]>
  readonly renderTitle?: (state: State) => string | Promise<string>
  readonly renderWorkbenchLayout?: (state: State) => ViewWorkbenchLayout | undefined | Promise<ViewWorkbenchLayout | undefined>
  readonly save?: (state: State) => State | Promise<State>
  readonly saveState?: (state: State) => unknown
}

export type View<State = unknown, ComponentState = unknown> = InstanceView<State, ComponentState> | StatefulView<State>

export interface RegisteredView {
  readonly displayName?: string
  readonly eventListeners?: readonly DomEventListener[]
  readonly icon?: string
  readonly id: string
  readonly kind?: ViewKind
  readonly name?: string
  readonly preferredLocation: ViewPreferredLocation
  readonly stateful?: boolean
  readonly title?: string
}

export interface ViewRegistrySnapshot {
  readonly views: readonly RegisteredView[]
}

export interface ViewRenderResultDom {
  readonly css?: string
  readonly dom: readonly VirtualDomNode[]
  readonly focusSelector?: string
  readonly modified?: boolean
  readonly scrollPosition?: ViewScrollPosition
  readonly selections?: readonly ViewSelection[]
  readonly title?: string
  readonly type: 'setDom'
  readonly workbenchLayout?: ViewWorkbenchLayout
}

export interface ViewRenderResultPatches {
  readonly css?: string
  readonly focusSelector?: string
  readonly modified?: boolean
  readonly patches: readonly unknown[]
  readonly scrollPosition?: ViewScrollPosition
  readonly selections?: readonly ViewSelection[]
  readonly title?: string
  readonly type: 'setPatches'
  readonly workbenchLayout?: ViewWorkbenchLayout
}

export type ViewRenderResult = ViewRenderResultDom | ViewRenderResultPatches
