'use strict'

// WorkerRuntimeV2 host for the Venstar thermostat Worker plugin
// (github.com/exergyheat/mdk-worker-venstar, checked out at ~/mdk-worker-venstar).
// The device list is fixed at construction, taken from site.deploy.json
// `venstar.devices`: [{ id, opts: { host, port?, timeoutMs? }, metadata? }].
const path = require('path')
const debug = require('debug')('mdk:example:venstar-adapter')
const { WorkerRuntimeV2 } = require('@tetherto/mdk-worker')

const PKG_DIR = process.env.VENSTAR_WORKER_DIR || path.join(require('os').homedir(), 'mdk-worker-venstar')

async function startVenstarWorker (opts) {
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
  debug('venstar worker %s up: %d devices', opts.workerId, devices.length)

  return { runtime, seeded: devices.length, stop: () => runtime.stop() }
}

module.exports = { startVenstarWorker }
