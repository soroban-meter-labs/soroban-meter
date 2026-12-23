import { RpcError, callRpc } from './client.js';

const CONFIG_SETTING = 8;

// [our name, ConfigSettingID, setting name, field name]
const LIMITS = [
  ['cpuInsns', 1, 'contract_compute_v0', 'tx_max_instructions'],
  ['readBytes', 2, 'contract_ledger_cost_v0', 'tx_max_disk_read_bytes'],
  ['writeBytes', 2, 'contract_ledger_cost_v0', 'tx_max_write_bytes'],
  ['readWriteEntries', 2, 'contract_ledger_cost_v0', 'tx_max_write_ledger_entries'],
  ['footprintEntries', 15, 'contract_ledger_cost_ext_v0', 'tx_max_footprint_entries'],
  ['eventBytes', 4, 'contract_events_v0', 'tx_max_contract_events_size_bytes'],
];

function configSettingKey(id) {
  const key = Buffer.alloc(8);
  key.writeUInt32BE(CONFIG_SETTING, 0);
  key.writeUInt32BE(id, 4);
  return key.toString('base64');
}

/**
 * Read the network's current per-transaction limits. Takes the same options as
 * `simulateTransaction`, without `transaction` and `instructionLeeway`.
 *
 * @returns {Promise<{ cpuInsns: number, readBytes: number, writeBytes: number, readWriteEntries: number, footprintEntries: number, eventBytes: number, latestLedger: number }>}
 */
export async function getNetworkLimits(options) {
  const ids = [...new Set(LIMITS.map(([, id]) => id))].sort((a, b) => a - b);
  const result = await callRpc('getLedgerEntries', { keys: ids.map(configSettingKey), xdrFormat: 'json' }, options);
  const settings = Object.assign({}, ...(result.entries ?? []).map((entry) => entry.dataJson?.config_setting));

  const limits = {};
  for (const [name, , setting, field] of LIMITS) {
    const value = Number(settings[setting]?.[field]);
    if (!Number.isInteger(value) || value < 0) {
      throw new RpcError(`the RPC did not return a usable ${field} network limit`);
    }
    limits[name] = value;
  }
  return { ...limits, latestLedger: result.latestLedger };
}
