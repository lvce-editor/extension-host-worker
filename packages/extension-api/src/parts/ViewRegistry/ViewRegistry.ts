import { ExtensionManagementWorker } from '@lvce-editor/rpc-registry'
import { diffTree, validate as validateVirtualDom, type VirtualDomNode } from '@lvce-editor/virtual-dom-worker'
import type { Disposable } from '../Disposable/Disposable.ts'
import type {
  DomEventListener,
  MenuEntry,
  RegisteredView,
  StatefulView,
  View,
  ViewAction,
  ViewContext,
  ViewEvent,
  ViewRegistrySnapshot,
  ViewRenderResult,
  ViewScrollPosition,
  ViewSelection,
  VirtualDomViewInstance,
} from '../View/View.ts'
import { registerCommand } from '../CommandRegistry/CommandRegistry.ts'
import * as ExtensionApiCommandRegistry from '../ExtensionApiCommandRegistry/ExtensionApiCommandRegistry.ts'
import { ExtensionApiError } from '../ExtensionApiError/ExtensionApiError.ts'
import { getViewErrorVirtualDom, isViewError } from '../GetViewErrorVirtualDom/GetViewErrorVirtualDom.ts'
import * as ViewletStates from '../ViewletStates/ViewletStates.ts'
import * as ViewStatusBarItems from '../ViewStatusBarItems/ViewStatusBarItems.ts'

const views: Record<string, View> = Object.create(null)
const instances: Record<number, VirtualDomViewInstance> = Object.create(null)
const instanceUidsByView: Record<string, Set<number>> = Object.create(null)
const renderedDoms: Record<number, readonly VirtualDomNode[]> = Object.create(null)
const contexts: Record<number, Readonly<Record<string, boolean>>> = Object.create(null)
const contextViewIds: Record<number, string> = Object.create(null)
const viewCommandDisposables: Record<string, readonly Disposable[]> = Object.create(null)

const isStatefulView = (view: View): view is StatefulView => typeof view.createInitialState === 'function'

interface ContextChange {
  readonly changed: boolean
  readonly newContext: Readonly<Record<string, boolean>>
  readonly oldContext: Readonly<Record<string, boolean>>
}

const assertBoolean = (value: unknown, message: string): void => {
  if (value !== undefined && typeof value !== 'boolean') {
    throw new ExtensionApiError(message)
  }
}

const assertNumber: (value: unknown, message: string) => asserts value is number = (value, message) => {
  if (typeof value !== 'number') {
    throw new ExtensionApiError(message)
  }
}

const assertString: (value: unknown, message: string) => asserts value is string = (value, message) => {
  if (typeof value !== 'string' || value.length === 0) {
    throw new ExtensionApiError(message)
  }
}

const assertEventListener: (viewId: string, listener: unknown, index: number) => asserts listener is DomEventListener = (viewId, listener, index) => {
  if (!listener || typeof listener !== 'object') {
    throw new ExtensionApiError(`view ${viewId} event listener ${index} must be an object`)
  }
  const eventListener = listener as DomEventListener
  if (typeof eventListener.name !== 'string' && typeof eventListener.name !== 'number') {
    throw new ExtensionApiError(`view ${viewId} event listener ${index} is missing name`)
  }
  if (!Array.isArray(eventListener.params) || eventListener.params.some((param) => typeof param !== 'string')) {
    throw new ExtensionApiError(`view ${viewId} event listener ${index} is missing params`)
  }
  assertBoolean(eventListener.capture, `view ${viewId} event listener ${index} has invalid capture`)
  assertBoolean(eventListener.passive, `view ${viewId} event listener ${index} has invalid passive`)
  assertBoolean(eventListener.preventDefault, `view ${viewId} event listener ${index} has invalid preventDefault`)
  assertBoolean(eventListener.stopPropagation, `view ${viewId} event listener ${index} has invalid stopPropagation`)
  if (
    eventListener.trackPointerEvents !== undefined &&
    (!Array.isArray(eventListener.trackPointerEvents) ||
      eventListener.trackPointerEvents.some((event) => typeof event !== 'string' && typeof event !== 'number'))
  ) {
    throw new ExtensionApiError(`view ${viewId} event listener ${index} has invalid trackPointerEvents`)
  }
}

const assertEventListeners = (view: View): void => {
  if (view.eventListeners === undefined) {
    return
  }
  if (!Array.isArray(view.eventListeners)) {
    throw new ExtensionApiError(`view ${view.id} eventListeners must be an array`)
  }
  for (const [index, listener] of view.eventListeners.entries()) {
    assertEventListener(view.id, listener, index)
  }
}

const assertCommands = (view: View): void => {
  if (view.commands === undefined) {
    return
  }
  if (view.kind !== 'virtualDom') {
    throw new ExtensionApiError(`view ${view.id} commands require virtualDom kind`)
  }
  if (!view.commands || typeof view.commands !== 'object' || Array.isArray(view.commands)) {
    throw new ExtensionApiError(`view ${view.id} commands must be an object`)
  }
  for (const [id, command] of Object.entries(view.commands)) {
    assertString(id, `view ${view.id} command is missing id`)
    if (typeof command !== 'function') {
      throw new ExtensionApiError(`view ${view.id} command ${id} must be a function`)
    }
  }
}

const assertView = (view: View): void => {
  if (!view) {
    throw new ExtensionApiError('view is not defined')
  }
  if (typeof view.id !== 'string' || view.id.length === 0) {
    throw new ExtensionApiError('view is missing id')
  }
  const candidate = view as View & { readonly render?: unknown }
  if (typeof candidate.create !== 'function' && typeof candidate.createInitialState !== 'function') {
    throw new ExtensionApiError(`view ${view.id} is missing create function`)
  }
  if (typeof candidate.createInitialState === 'function' && typeof candidate.render !== 'function') {
    throw new ExtensionApiError(`view ${view.id} is missing render function`)
  }
  if (
    !isStatefulView(view) &&
    (view.getComponentState !== undefined || view.setComponentState !== undefined) &&
    (typeof view.getComponentState !== 'function' || typeof view.setComponentState !== 'function')
  ) {
    throw new ExtensionApiError(`view ${view.id} component state requires getComponentState and setComponentState`)
  }
  if (view.id in views) {
    throw new ExtensionApiError(`view ${view.id} is already registered`)
  }
  if (view.preferredLocation !== undefined && view.preferredLocation !== 'preview' && view.preferredLocation !== 'sideBar') {
    throw new ExtensionApiError(`view ${view.id} has invalid preferredLocation`)
  }
  assertCommands(view)
  assertEventListeners(view)
}

const toRegisteredView = (view: View): RegisteredView => {
  const displayName = view.displayName || view.name || view.title
  const registeredView: RegisteredView = {
    displayName,
    ...(view.eventListeners && { eventListeners: view.eventListeners }),
    icon: view.icon,
    id: view.id,
    name: view.name,
    preferredLocation: view.preferredLocation || 'sideBar',
    ...((isStatefulView(view) || typeof view.getComponentState === 'function') && { stateful: true }),
    title: displayName,
  }
  if (view.kind) {
    return {
      ...registeredView,
      kind: view.kind,
    }
  }
  return registeredView
}

const getActiveViewInstance = (viewId: string): [number, VirtualDomViewInstance] | undefined => {
  const instanceUids = instanceUidsByView[viewId]
  if (!instanceUids) {
    return undefined
  }
  const uid = [...instanceUids].at(-1)
  if (uid === undefined) {
    return undefined
  }
  return [uid, instances[uid]]
}

const executeViewCommand = async (view: View, commandId: string, args: readonly unknown[]): Promise<void> => {
  const activeInstance = getActiveViewInstance(view.id)
  if (!activeInstance) {
    return
  }
  const [uid, instance] = activeInstance
  const command = view.commands![commandId]
  if (isStatefulView(view)) {
    const newState = await command(ViewletStates.get(uid), ...(args as never[]))
    assertViewState(view.id, newState)
    ViewletStates.replace(uid, newState)
  } else {
    const newInstance = await command(instance, ...(args as never[]))
    assertVirtualDomViewInstance(view.id, newInstance)
    instances[uid] = newInstance
  }
  await ExtensionManagementWorker.invoke('Extensions.requestViewRerender', uid)
}

const registerViewCommands = (view: View): readonly Disposable[] => {
  const disposables: Disposable[] = []
  try {
    for (const id of Object.keys(view.commands || {})) {
      disposables.push(
        registerCommand({
          execute(...args: readonly unknown[]) {
            return executeViewCommand(view, id, args)
          },
          id,
        }),
      )
    }
  } catch (error) {
    for (const disposable of disposables) {
      disposable.dispose()
    }
    throw error
  }
  return disposables
}

export const registerView = <State, ComponentState = unknown>(view: View<State, ComponentState>): Disposable => {
  const registeredView = view as unknown as View
  assertView(registeredView)
  const commandDisposables = registerViewCommands(registeredView)
  views[view.id] = registeredView
  viewCommandDisposables[view.id] = commandDisposables
  ExtensionApiCommandRegistry.registerCommandMap(commandMap)
  return {
    dispose(): void {
      for (const disposable of commandDisposables) {
        disposable.dispose()
      }
      delete views[view.id]
      delete viewCommandDisposables[view.id]
    },
  }
}

export const executeViewProvider = (id: string): unknown => {
  const view = views[id]
  if (!view) {
    throw new ExtensionApiError(`view ${id} not found`)
  }
  return isStatefulView(view) ? view.createInitialState() : view.create()
}

const assertVirtualDomViewInstance: (id: string, instance: unknown) => asserts instance is VirtualDomViewInstance = (id, instance) => {
  if (!instance || typeof instance !== 'object') {
    throw new ExtensionApiError(`view ${id} did not return a view instance`)
  }
  if (typeof (instance as VirtualDomViewInstance).render !== 'function') {
    throw new ExtensionApiError(`view ${id} instance is missing render function`)
  }
}

const assertViewState = (viewId: string, state: unknown): void => {
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    throw new ExtensionApiError(`view ${viewId} state must be an object`)
  }
}

const addWorkbenchLayoutRenderer = (view: StatefulView, uid: number, instance: Record<string, unknown>): void => {
  if (view.renderWorkbenchLayout) {
    instance.renderWorkbenchLayout = () => view.renderWorkbenchLayout!(ViewletStates.get(uid))
  }
}

const createStatefulViewInstance = (view: StatefulView, uid: number): VirtualDomViewInstance => {
  const instance: Record<string, unknown> = {
    render() {
      return view.render(ViewletStates.get(uid))
    },
  }
  if (view.dispose) {
    instance.dispose = () => view.dispose!(ViewletStates.get(uid))
  }
  if (view.getContext) {
    instance.getContext = () => view.getContext!(ViewletStates.get(uid))
  }
  if (view.getCss) {
    instance.getCss = () => view.getCss!(ViewletStates.get(uid))
  }
  if (view.getMenuEntries) {
    instance.getMenuEntries = (menuId: string) => view.getMenuEntries!(ViewletStates.get(uid), menuId)
  }
  if (view.handleEvent) {
    instance.handleEvent = async (event: ViewEvent) => {
      const newState = await view.handleEvent!(ViewletStates.get(uid), event)
      assertViewState(view.id, newState)
      ViewletStates.replace(uid, newState)
    }
  }
  if (view.isDirty) {
    instance.isDirty = () => view.isDirty!(ViewletStates.get(uid))
  }
  if (view.save) {
    instance.save = async () => {
      const newState = await view.save!(ViewletStates.get(uid))
      assertViewState(view.id, newState)
      ViewletStates.replace(uid, newState)
    }
  }
  if (view.renderActions) {
    instance.renderActions = () => view.renderActions!(ViewletStates.get(uid))
  }
  if (view.renderActionsDom) {
    instance.renderActionsDom = () => view.renderActionsDom!(ViewletStates.get(uid))
  }
  if (view.renderFocus) {
    instance.renderFocus = (oldContext: Readonly<Record<string, boolean>>, newContext: Readonly<Record<string, boolean>>) =>
      view.renderFocus!(ViewletStates.get(uid), oldContext, newContext)
  }
  if (view.renderScrollPosition) {
    instance.renderScrollPosition = () => view.renderScrollPosition!(ViewletStates.get(uid))
  }
  if (view.renderSelections) {
    instance.renderSelections = () => view.renderSelections!(ViewletStates.get(uid))
  }
  if (view.renderStatusBarItems) {
    instance.renderStatusBarItems = () => view.renderStatusBarItems!(ViewletStates.get(uid))
  }
  addWorkbenchLayoutRenderer(view, uid, instance)
  if (view.renderTitle) {
    instance.renderTitle = () => view.renderTitle!(ViewletStates.get(uid))
  }
  if (view.saveState) {
    instance.saveState = () => view.saveState!(ViewletStates.get(uid))
  }
  return instance as unknown as VirtualDomViewInstance
}

const getVirtualDomInstance = (uid: number): VirtualDomViewInstance => {
  const instance = instances[uid]
  if (!instance) {
    throw new ExtensionApiError(`view instance ${uid} not found`)
  }
  return instance
}

const renderDom = async (viewId: string, instance: VirtualDomViewInstance): Promise<readonly VirtualDomNode[]> => {
  const dom = await instance.render()
  if (isViewError(dom)) {
    return getViewErrorVirtualDom(viewId, dom)
  }
  if (!Array.isArray(dom)) {
    throw new ExtensionApiError('view render result must be an array')
  }
  if (!validateVirtualDom(dom)) {
    throw new ExtensionApiError(`view ${viewId} render result must be valid virtual dom`)
  }
  return dom
}

const normalizeMenuEntry = (entry: unknown, index: number): MenuEntry => {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    throw new ExtensionApiError(`menu entry ${index} must be an object`)
  }
  const menuEntry = entry as MenuEntry
  assertString(menuEntry.id, `menu entry ${index} is missing id`)
  assertString(menuEntry.label, `menu entry ${index} is missing label`)
  assertString(menuEntry.command, `menu entry ${index} is missing command`)
  if (menuEntry.flags !== undefined && typeof menuEntry.flags !== 'number') {
    throw new ExtensionApiError(`menu entry ${index} has invalid flags`)
  }
  if (menuEntry.args !== undefined && !Array.isArray(menuEntry.args)) {
    throw new ExtensionApiError(`menu entry ${index} has invalid args`)
  }
  return {
    command: menuEntry.command,
    flags: menuEntry.flags ?? 0,
    id: menuEntry.id,
    label: menuEntry.label,
    ...(menuEntry.args && { args: menuEntry.args }),
  }
}

const normalizeMenuEntries = (entries: unknown): readonly MenuEntry[] => {
  if (!Array.isArray(entries)) {
    throw new ExtensionApiError('view menu entries must be an array')
  }
  return entries.map(normalizeMenuEntry)
}

const normalizeViewAction = (action: unknown, index: number): ViewAction => {
  if (!action || typeof action !== 'object' || Array.isArray(action)) {
    throw new ExtensionApiError(`view action ${index} must be an object`)
  }
  const viewAction = action as ViewAction
  assertString(viewAction.title, `view action ${index} is missing title`)
  assertString(viewAction.icon, `view action ${index} is missing icon`)
  assertString(viewAction.command, `view action ${index} is missing command`)
  return {
    command: viewAction.command,
    icon: viewAction.icon,
    title: viewAction.title,
  }
}

const normalizeViewActions = (actions: unknown): readonly ViewAction[] => {
  if (!Array.isArray(actions)) {
    throw new ExtensionApiError('view actions must be an array')
  }
  return actions.map(normalizeViewAction)
}

const normalizeViewSelection = (selection: unknown, index: number): ViewSelection => {
  if (!selection || typeof selection !== 'object' || Array.isArray(selection)) {
    throw new ExtensionApiError(`view selection ${index} must be an object`)
  }
  const viewSelection = selection as ViewSelection
  assertString(viewSelection.name, `view selection ${index} is missing name`)
  assertNumber(viewSelection.start, `view selection ${index} is missing start`)
  assertNumber(viewSelection.end, `view selection ${index} is missing end`)
  return {
    end: viewSelection.end,
    name: viewSelection.name,
    start: viewSelection.start,
  }
}

const normalizeViewSelections = (selections: unknown): readonly ViewSelection[] => {
  if (!Array.isArray(selections)) {
    throw new ExtensionApiError('view selections must be an array')
  }
  return selections.map(normalizeViewSelection)
}

const normalizeViewScrollPosition = (scrollPosition: unknown): readonly [] | ViewScrollPosition => {
  if (!Array.isArray(scrollPosition)) {
    throw new ExtensionApiError('view scroll position must be an array')
  }
  if (scrollPosition.length === 0) {
    return []
  }
  if (scrollPosition.length !== 2) {
    throw new ExtensionApiError('view scroll position must contain a selector and scroll top')
  }
  assertString(scrollPosition[0], 'view scroll position is missing selector')
  assertNumber(scrollPosition[1], 'view scroll position is missing scroll top')
  return [scrollPosition[0], scrollPosition[1]]
}

const renderPatches = async (uid: number, instance: VirtualDomViewInstance): Promise<ViewRenderResult> => {
  const oldDom = renderedDoms[uid] || []
  const newDom = await renderDom(contextViewIds[uid], instance)
  renderedDoms[uid] = newDom
  const patches = diffTree(oldDom, newDom)
  return {
    patches,
    type: 'setPatches',
  }
}

const normalizeContext = (context: unknown): Readonly<Record<string, boolean>> => {
  if (!context || typeof context !== 'object' || Array.isArray(context)) {
    return {}
  }
  const normalized: Record<string, boolean> = {}
  for (const [key, value] of Object.entries(context)) {
    if (typeof value === 'boolean') {
      normalized[key] = value
    }
  }
  return normalized
}

const isSameContext = (oldContext: Readonly<Record<string, boolean>>, newContext: Readonly<Record<string, boolean>>): boolean => {
  const oldKeys = Object.keys(oldContext)
  const newKeys = Object.keys(newContext)
  if (oldKeys.length !== newKeys.length) {
    return false
  }
  for (const key of oldKeys) {
    if (oldContext[key] !== newContext[key]) {
      return false
    }
  }
  return true
}

const unchangedContext: ContextChange = {
  changed: false,
  newContext: {},
  oldContext: {},
}

const maybeNotifyContextChanged = async (uid: number, viewId: string, instance: VirtualDomViewInstance): Promise<ContextChange> => {
  if (typeof instance.getContext !== 'function') {
    return unchangedContext
  }
  const oldContext = contexts[uid] || {}
  const newContext = normalizeContext(instance.getContext())
  if (isSameContext(oldContext, newContext)) {
    return {
      changed: false,
      newContext,
      oldContext,
    }
  }
  if (Object.keys(newContext).length === 0) {
    delete contexts[uid]
  } else {
    contexts[uid] = newContext
  }
  await ExtensionManagementWorker.invoke('Extensions.handleViewContextChange', uid, viewId, newContext)
  return {
    changed: true,
    newContext,
    oldContext,
  }
}

const renderFocus = async (instance: VirtualDomViewInstance, contextChange: ContextChange): Promise<string> => {
  if (!contextChange.changed || typeof instance.renderFocus !== 'function') {
    return ''
  }
  const focusSelector = await instance.renderFocus(contextChange.oldContext, contextChange.newContext)
  if (typeof focusSelector !== 'string') {
    throw new ExtensionApiError('view renderFocus result must be a string')
  }
  return focusSelector
}

const withFocusSelector = async (
  result: ViewRenderResult,
  instance: VirtualDomViewInstance,
  contextChange: ContextChange,
): Promise<ViewRenderResult> => {
  const focusSelector = await renderFocus(instance, contextChange)
  if (!focusSelector) {
    return result
  }
  return {
    ...result,
    focusSelector,
  }
}

const withCss = async (result: ViewRenderResult, instance: VirtualDomViewInstance): Promise<ViewRenderResult> => {
  if (typeof instance.getCss !== 'function') {
    return result
  }
  const css = await instance.getCss()
  if (typeof css !== 'string') {
    throw new ExtensionApiError('view getCss result must be a string')
  }
  return {
    ...result,
    css,
  }
}

const withTitle = async (result: ViewRenderResult, instance: VirtualDomViewInstance): Promise<ViewRenderResult> => {
  if (typeof instance.renderTitle !== 'function') {
    return result
  }
  const title = await instance.renderTitle()
  if (typeof title !== 'string') {
    throw new ExtensionApiError('view renderTitle result must be a string')
  }
  return {
    ...result,
    title,
  }
}

const withSelections = async (result: ViewRenderResult, instance: VirtualDomViewInstance): Promise<ViewRenderResult> => {
  if (typeof instance.renderSelections !== 'function') {
    return result
  }
  const selections = normalizeViewSelections(await instance.renderSelections())
  if (selections.length === 0) {
    return result
  }
  return {
    ...result,
    selections,
  }
}

const withScrollPosition = async (result: ViewRenderResult, instance: VirtualDomViewInstance): Promise<ViewRenderResult> => {
  if (typeof instance.renderScrollPosition !== 'function') {
    return result
  }
  const scrollPosition = normalizeViewScrollPosition(await instance.renderScrollPosition())
  if (scrollPosition.length === 0) {
    return result
  }
  return {
    ...result,
    scrollPosition,
  }
}

const withWorkbenchLayout = async (result: ViewRenderResult, instance: VirtualDomViewInstance): Promise<ViewRenderResult> => {
  if (typeof instance.renderWorkbenchLayout !== 'function') {
    return result
  }
  const workbenchLayout = await instance.renderWorkbenchLayout()
  if (workbenchLayout === undefined) {
    return result
  }
  if (workbenchLayout !== 'ide' && workbenchLayout !== 'ai-native') {
    throw new ExtensionApiError('view renderWorkbenchLayout result must be ide, ai-native or undefined')
  }
  return { ...result, workbenchLayout }
}

const withRenderMetadata = async (
  uid: number,
  viewId: string,
  result: ViewRenderResult,
  instance: VirtualDomViewInstance,
  contextChange: ContextChange,
): Promise<ViewRenderResult> => {
  const resultWithCss = await withCss(result, instance)
  const resultWithFocus = await withFocusSelector(resultWithCss, instance, contextChange)
  const resultWithSelections = await withSelections(resultWithFocus, instance)
  const resultWithScrollPosition = await withScrollPosition(resultWithSelections, instance)
  const resultWithTitle = await withTitle(resultWithScrollPosition, instance)
  const resultWithLayout = await withWorkbenchLayout(resultWithTitle, instance)
  await ViewStatusBarItems.renderViewStatusBarItems(uid, viewId, instance)
  if (typeof instance.isDirty !== 'function') {
    return resultWithLayout
  }
  const modified = instance.isDirty()
  if (typeof modified !== 'boolean') {
    throw new ExtensionApiError('view isDirty result must be a boolean')
  }
  return { ...resultWithLayout, modified }
}

const maybeClearContext = async (uid: number, viewId: string): Promise<void> => {
  if (!contexts[uid]) {
    return
  }
  delete contexts[uid]
  await ExtensionManagementWorker.invoke('Extensions.handleViewContextChange', uid, viewId, {})
}

export const createViewInstance = async (viewId: string, uid: number, context?: ViewContext): Promise<ViewRenderResult> => {
  const view = views[viewId]
  if (!view) {
    throw new ExtensionApiError(`view ${viewId} not found`)
  }
  if (view.kind !== 'virtualDom') {
    throw new ExtensionApiError(`view ${viewId} is not a virtual dom view`)
  }
  const viewContext = {
    ...context,
    requestRerender() {
      return ExtensionManagementWorker.invoke('Extensions.requestViewRerender', uid) as Promise<void>
    },
    showContextMenu(menuId: string, x: number, y: number) {
      assertString(menuId, 'menuId must be a string')
      assertNumber(x, 'x must be a number')
      assertNumber(y, 'y must be a number')
      return ExtensionManagementWorker.invoke('Extensions.showViewContextMenu', uid, viewId, menuId, x, y) as Promise<void>
    },
    uid,
    viewId,
  }
  let instance: VirtualDomViewInstance
  if (isStatefulView(view)) {
    const initialState = await view.createInitialState(viewContext)
    assertViewState(viewId, initialState)
    ViewletStates.initialize(uid, initialState)
    instance = createStatefulViewInstance(view, uid)
  } else {
    const createdInstance = await view.create(viewContext)
    assertVirtualDomViewInstance(viewId, createdInstance)
    instance = createdInstance
  }
  assertVirtualDomViewInstance(viewId, instance)
  instances[uid] = instance
  const instanceUids = instanceUidsByView[viewId] || new Set<number>()
  instanceUids.add(uid)
  instanceUidsByView[viewId] = instanceUids
  contextViewIds[uid] = viewId
  const dom = await renderDom(viewId, instance)
  renderedDoms[uid] = dom
  const result: ViewRenderResult = {
    dom,
    type: 'setDom',
  }
  const contextChange = await maybeNotifyContextChanged(uid, viewId, instance)
  return withRenderMetadata(uid, viewId, result, instance, contextChange)
}

export const dispatchViewEvent = async (uid: number, event: ViewEvent): Promise<ViewRenderResult> => {
  const instance = getVirtualDomInstance(uid)
  const instanceUids = instanceUidsByView[contextViewIds[uid]]
  instanceUids.delete(uid)
  instanceUids.add(uid)
  if (event.handler) {
    const handler = (instance as unknown as Readonly<Record<string, unknown>>)[event.handler]
    if (typeof handler !== 'function') {
      throw new TypeError(`view event handler ${event.handler} is not a function`)
    }
    await Reflect.apply(handler, instance, event.args || [])
  } else if (typeof instance.handleEvent === 'function') {
    await instance.handleEvent(event)
  }
  const result = await renderPatches(uid, instance)
  const contextChange = await maybeNotifyContextChanged(uid, contextViewIds[uid], instance)
  return withRenderMetadata(uid, contextViewIds[uid], result, instance, contextChange)
}

export const renderViewInstance = async (uid: number): Promise<ViewRenderResult> => {
  const instance = getVirtualDomInstance(uid)
  const result = await renderPatches(uid, instance)
  const contextChange = await maybeNotifyContextChanged(uid, contextViewIds[uid], instance)
  return withRenderMetadata(uid, contextViewIds[uid], result, instance, contextChange)
}

export const setViewInstanceActive = async (uid: number, active: boolean): Promise<void> => {
  getVirtualDomInstance(uid)
  if (typeof active !== 'boolean') {
    throw new ExtensionApiError('view instance active state must be a boolean')
  }
  await ViewStatusBarItems.setViewInstanceActive(uid, active)
}

export const disposeViewInstance = async (uid: number): Promise<void> => {
  const instance = instances[uid]
  const viewId = contextViewIds[uid]
  try {
    if (instance && typeof instance.dispose === 'function') {
      await instance.dispose()
    }
  } finally {
    await ViewStatusBarItems.disposeViewStatusBarItems(uid)
    try {
      await maybeClearContext(uid, viewId)
    } finally {
      const instanceUids = instanceUidsByView[viewId]
      instanceUids?.delete(uid)
      if (instanceUids?.size === 0) {
        delete instanceUidsByView[viewId]
      }
      delete instances[uid]
      delete renderedDoms[uid]
      delete contextViewIds[uid]
      ViewletStates.remove(uid)
    }
  }
}

export const saveViewInstanceState = async (uid: number): Promise<unknown> => {
  const instance = getVirtualDomInstance(uid)
  if (typeof instance.saveState !== 'function') {
    return undefined
  }
  return instance.saveState()
}

export const getViewInstanceState = (uid: number): unknown => {
  const instance = getVirtualDomInstance(uid)
  const view = views[contextViewIds[uid]]
  if (!isStatefulView(view) && view.getComponentState) {
    return view.getComponentState(instance)
  }
  return ViewletStates.get(uid)
}

export const setViewInstanceState = async (uid: number, newState: unknown): Promise<ViewRenderResult> => {
  const instance = getVirtualDomInstance(uid)
  const viewId = contextViewIds[uid]
  const view = views[viewId]
  assertViewState(viewId, newState)
  if (!isStatefulView(view) && view.getComponentState && view.setComponentState) {
    const oldState = structuredClone(await view.getComponentState(instance))
    try {
      await view.setComponentState(instance, newState)
      return await renderViewInstance(uid)
    } catch (error) {
      await view.setComponentState(instance, oldState)
      throw error
    }
  }
  const oldState = ViewletStates.get(uid)
  ViewletStates.replace(uid, newState)
  try {
    return await renderViewInstance(uid)
  } catch (error) {
    ViewletStates.replace(uid, oldState)
    throw error
  }
}

export const getViewMenuEntries = async (uid: number, menuId: string): Promise<readonly MenuEntry[]> => {
  assertString(menuId, 'menuId must be a string')
  const instance = getVirtualDomInstance(uid)
  if (typeof instance.getMenuEntries !== 'function') {
    return []
  }
  return normalizeMenuEntries(await instance.getMenuEntries(menuId))
}

export const getViewActions = async (uid: number): Promise<readonly ViewAction[]> => {
  const instance = getVirtualDomInstance(uid)
  if (typeof instance.renderActions !== 'function') {
    return []
  }
  return normalizeViewActions(await instance.renderActions())
}

export const getViewActionsDom = (uid: number): readonly VirtualDomNode[] | undefined => {
  const instance = getVirtualDomInstance(uid)
  if (typeof instance.renderActionsDom !== 'function') {
    return undefined
  }
  const dom = instance.renderActionsDom()
  if (!Array.isArray(dom)) {
    throw new TypeError('view renderActionsDom result must be an array')
  }
  return dom
}

export const getViewRegistrySnapshot = (): ViewRegistrySnapshot => {
  return {
    views: Object.values(views).map(toRegisteredView),
  }
}

const commandMap = {
  'ExtensionApi.createViewInstance': createViewInstance,
  'ExtensionApi.dispatchViewEvent': dispatchViewEvent,
  'ExtensionApi.disposeViewInstance': disposeViewInstance,
  'ExtensionApi.executeViewProvider': executeViewProvider,
  'ExtensionApi.getViewActions': getViewActions,
  'ExtensionApi.getViewActionsDom': getViewActionsDom,
  'ExtensionApi.getViewInstanceState': getViewInstanceState,
  'ExtensionApi.getViewMenuEntries': getViewMenuEntries,
  'ExtensionApi.getViewRegistrySnapshot': getViewRegistrySnapshot,
  'ExtensionApi.renderViewInstance': renderViewInstance,
  'ExtensionApi.saveViewInstanceState': saveViewInstanceState,
  'ExtensionApi.setViewInstanceActive': setViewInstanceActive,
  'ExtensionApi.setViewInstanceState': setViewInstanceState,
}

export const resetViewRegistry = (): void => {
  ViewStatusBarItems.resetViewStatusBarItems()
  ViewletStates.reset()
  for (const id of Object.keys(views)) {
    for (const disposable of viewCommandDisposables[id] || []) {
      disposable.dispose()
    }
    delete views[id]
    delete viewCommandDisposables[id]
  }
  for (const uid of Object.keys(instances)) {
    delete instances[Number(uid)]
  }
  for (const uid of Object.keys(renderedDoms)) {
    delete renderedDoms[Number(uid)]
  }
  for (const uid of Object.keys(contexts)) {
    delete contexts[Number(uid)]
  }
  for (const uid of Object.keys(contextViewIds)) {
    delete contextViewIds[Number(uid)]
  }
  for (const viewId of Object.keys(instanceUidsByView)) {
    delete instanceUidsByView[viewId]
  }
}
