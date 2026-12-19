import { LazyTransferMessagePortRpcParent } from '@lvce-editor/rpc'
import { ExtensionManagementWorker, FileSystemWorker } from '@lvce-editor/rpc-registry'

let fileSystemWorkerPromise: Promise<void> | undefined

const send = async (port: MessagePort): Promise<void> => {
  await ExtensionManagementWorker.invokeAndTransfer('Extensions.sendMessagePortToFileSystemWorker', port)
}

export const initializeFileSystemWorker = async (): Promise<void> => {
  if (fileSystemWorkerPromise) {
    return fileSystemWorkerPromise
  }
  // Older @lvce-editor/rpc versions return a promise, newer versions return the lazy rpc directly.
  fileSystemWorkerPromise = Promise.resolve(
    LazyTransferMessagePortRpcParent.create({
      commandMap: {},
      send,
    }),
  ).then((rpc) => {
    FileSystemWorker.set(rpc)
  })
  return fileSystemWorkerPromise
}

export const resetFileSystemWorker = (): void => {
  fileSystemWorkerPromise = undefined
}
