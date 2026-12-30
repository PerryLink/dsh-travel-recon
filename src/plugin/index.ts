import path from'node:path';import type{Context}from'@deepseek-ai/cordis';import{createTools}from'./tools.js';import{openTravel}from'./storage.js'
export const name='dsh-travel-recon';export const inject=['tools','storageDomain']
export async function apply(ctx: Context): Promise<void> {
  const baseDir = process.env.DSH_TRAVEL_HOME ?? path.join(process.env.DSH_HOME ?? process.cwd(), 'storages', 'dsh-travel-recon')
  const fiber = (ctx as { fiber?: { isDisposed?: boolean; uid?: number | null; signal?: AbortSignal } }).fiber
  if (fiber?.isDisposed || fiber?.signal?.aborted || fiber?.uid === null) return
  const { trips, invoices, cards, matches } = await openTravel(ctx)
  if (fiber?.isDisposed || fiber?.signal?.aborted || fiber?.uid === null) return
  const registerTools = () => {
    const disposers = createTools({ trips, invoices, cards, matches, baseDir }).map((t) => ctx.tools.register(t))
    return () => {
      for (let i = disposers.length - 1; i >= 0; i -= 1) {
        if (typeof disposers[i] === 'function') disposers[i]()
      }
    }
  }
  if (typeof ctx.effect === 'function') ctx.effect(registerTools, 'dsh-travel-recon: tools')
  else registerTools()
}
