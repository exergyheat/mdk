'use strict'

// WorkerRuntimeV2 host for the Hydrapool pool Worker plugin
// (github.com/exergyheat/mdk-worker-hydrapool, checked out at ~/mdk-worker-hydrapool).
// The device list is fixed at construction, taken from site.deploy.json
// `hydrapool.devices`: [{ id, opts: { baseUrl?, btcaddress, workername?, timeoutMs? }, metadata? }].
const path = require('path')
const debug = require('debug')('mdk:example:hydrapool-adapter')
const { WorkerRuntimeV2 } = require('@tetherto/mdk-worker')

const PKG_DIR = process.env.HYDRAPOOL_WORKER_DIR || path.join(require('os').homedir(), 'mdk-worker-hydrapool')

async function startHydrapoolWorker (opts) {
  if (!opts || !opts.workerId) throw new Error('ERR_WORKER_ID_REQUIRED')
  if (!opts.storeDir) throw new Error('ERR_STORE_DIR_REQUIRED')

  const devices = (opts.devices || []).map((d) => ({
    deviceId: d.id,
    config: { ...d.opts },
    ...(d.metadata ? { metadata: d.metadata } : {})
  }))

  const runtime = new WorkerRuntimeV2(PKG_DIR, {
    workerId: opts.workerId,
    kernelTopic: opts.kernelTopic || null,
    bootstrap: opts.bootstrap || null,
    dhtHost: opts.dhtHost || null,
    storeDir: opts.storeDir,
    allowedKeys: opts.allowedKeys || [],
    allowAll: opts.allowAll === true,
    config: opts.config || {},
    devices
  })

  await runtime.start()
  debug('hydrapool worker %s up: %d devices', opts.workerId, devices.length)

  return { runtime, seeded: devices.length, stop: () => runtime.stop() }
}

module.exports = { startHydrapoolWorker }
