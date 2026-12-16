'use strict'

const { requestClient, throwIfRejected } = require('./utils')

// Only the Venstar Worker's write commands, each with the params it takes.
// The Worker re-validates everything (ranges, enums, the auto-mode gap).
const COMMANDS = Object.freeze({
  setMode: ['mode'],
  setFan: ['fan'],
  setSetpoints: ['heat', 'cool'],
  setAway: ['away']
})

// Sent as the signed-in user: the Kernel refuses it unless their roles allow
// writing this device, and logs them as the sender.
module.exports = async (req, ctx) => {
  const mdkClient = requestClient(req, ctx)
  if (!mdkClient) throw new Error('ERR_MDK_CLIENT_UNAVAILABLE')

  const deviceId = req.params && req.params.deviceId
  if (!deviceId) throw new Error('ERR_DEVICE_ID_REQUIRED')

  const body = req.body || {}
  const allowed = COMMANDS[body.command]
  if (!allowed) throw Object.assign(new Error('ERR_INVALID_THERMOSTAT_COMMAND'), { statusCode: 400 })

  const params = {}
  for (const key of allowed) if (body.params && body.params[key] !== undefined) params[key] = body.params[key]

  const result = await mdkClient.sendCommand(deviceId, body.command, params)
  throwIfRejected(result)

  return {
    deviceId,
    command: body.command,
    commandId: result && result.commandId,
    status: (result && result.status) || 'UNKNOWN'
  }
}
