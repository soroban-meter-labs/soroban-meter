import { base64ToBytes } from './xdr.js';

const SYSTEM = 0;
const CONTRACT = 1;
const DIAGNOSTIC = 2;

/** Size of one base64 DiagnosticEvent that counts towards the network's limit, or 0 if it does not count. */
function countedBytes(eventB64) {
  // DiagnosticEvent is: inSuccessfulContractCall, then a ContractEvent { ext, optional contract id, type, body }.
  const bytes = base64ToBytes(eventB64);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const hasContractId = view.getUint32(8);
  if (hasContractId > 1) throw new RangeError('invalid contract id flag');
  const type = view.getUint32(12 + (hasContractId ? 32 : 0));
  if (type !== SYSTEM && type !== CONTRACT && type !== DIAGNOSTIC) throw new RangeError(`unknown event type ${type}`);
  const inSuccessfulCall = view.getUint32(0) === 1;
  return inSuccessfulCall && type !== DIAGNOSTIC ? bytes.length - 4 : 0;
}

/**
 * Bytes that count towards the network's limit on contract events: the contract and system
 * events a call emits, plus its return value. Diagnostic events are not limited.
 *
 * @param {{ events?: string[], results?: { xdr?: string }[] }} result simulateTransaction result
 * @returns {number|null} `null` when the RPC gives no events or they cannot be read
 */
export function countEventBytes(result) {
  if (!Array.isArray(result.events)) return null;
  try {
    const events = result.events.reduce((total, event) => total + countedBytes(event), 0);
    const returned = result.results?.[0]?.xdr;
    return events + (returned ? base64ToBytes(returned).length : 0);
  } catch {
    return null;
  }
}
