import { deepStrictEqual, ok, strictEqual } from 'node:assert/strict'
import { test } from 'node:test'
import 'fake-indexeddb/auto'
import * as OutputChannelStorage from '../../../src/parts/OutputChannelStorage/OutputChannelStorage.ts'

const waitForRequest = <T>(request: IDBRequest<T>): Promise<T> => {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

test('output storage retires old path-specific databases while preserving shared output', async (t) => {
  const legacyName = 'lvce-editor-extension-output:/old-build/extensions/builtin.prettier/dist/prettierMain.js'
  const legacy = await waitForRequest(indexedDB.open(legacyName))
  t.after(() => legacy.close())
  const other = await waitForRequest(indexedDB.open('other-output'))
  other.close()
  const open = indexedDB.open('lvce-output-channels', 1)
  open.onupgradeneeded = () => {
    const store = open.result.createObjectStore('chunks', { autoIncrement: true })
    store.createIndex('extensionPath-channelId', ['extensionPath', 'channelId'])
    store.add({ channelId: 'prettier', extensionPath: 'test', text: 'existing' })
  }
  const database = await waitForRequest(open)
  t.after(() => database.close())

  const deleteDatabase = indexedDB.deleteDatabase.bind(indexedDB)
  const legacyDeleted = new Promise<void>((resolve) => {
    t.mock.method(indexedDB, 'deleteDatabase', (name: string) => {
      const request = deleteDatabase(name)
      request.onsuccess = () => resolve()
      return request
    })
  })

  await OutputChannelStorage.append('prettier', ' appended')
  strictEqual(await OutputChannelStorage.getLogs('prettier'), 'existing appended')

  legacy.close()
  await legacyDeleted
  const databases = await indexedDB.databases()
  deepStrictEqual(new Set(databases.map(({ name }) => name)), new Set(['lvce-output-channels', 'other-output']))
  deepStrictEqual([...database.objectStoreNames], ['chunks'])

  const store = database.transaction('chunks').objectStore('chunks')
  const chunks = await waitForRequest(store.getAll())
  strictEqual(chunks[1].channelId, 'prettier')
  strictEqual(chunks[1].text, ' appended')
  ok(typeof chunks[1].sessionId === 'string' && chunks[1].sessionId.length > 0)

  await OutputChannelStorage.replace('prettier', 'replaced')
  const [replaced] = await waitForRequest(database.transaction('chunks').objectStore('chunks').getAll())
  deepStrictEqual(replaced, { channelId: 'prettier', extensionPath: 'test', sessionId: chunks[1].sessionId, text: 'replaced' })
})
