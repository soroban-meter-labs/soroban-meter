// Print a base64 transaction that pays 1 stroop to N made-up addresses. `meter capacity` runs this
// once per size. Nothing is sent to the network except by stellar-cli, which only builds.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const NATIVE_TOKEN = 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC'; // XLM on testnet
const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const CONTRACT_VERSION = 16; // the version byte that makes an address start with "C"

function base32(bytes) {
  let bits = '';
  for (const byte of bytes) bits += byte.toString(2).padStart(8, '0');
  return bits.match(/.{1,5}/g).map((chunk) => BASE32[parseInt(chunk.padEnd(5, '0'), 2)]).join('');
}

function crc16(bytes) {
  let crc = 0;
  for (const byte of bytes) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i += 1) crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
  }
  return crc;
}

/** A valid contract address. Contract addresses can hold XLM without being created first. */
function recipient(index) {
  const payload = Buffer.concat([Buffer.from([CONTRACT_VERSION]), createHash('sha256').update(`recipient ${index}`).digest()]);
  const checksum = Buffer.alloc(2);
  checksum.writeUInt16LE(crc16(payload));
  return base32(Buffer.concat([payload, checksum]));
}

const count = Number(process.argv[2]);
const { PAYOUT_ID, SOURCE } = process.env;
if (!Number.isInteger(count) || count < 0 || !PAYOUT_ID || !SOURCE) {
  console.error('usage: PAYOUT_ID=<contract id> SOURCE=<stellar-cli identity> node build-transaction.mjs <recipients>');
  process.exit(1);
}

const recipients = JSON.stringify(Array.from({ length: count }, (_, index) => recipient(index)));
const invoke = ['contract', 'invoke', '--id', PAYOUT_ID, '--source', SOURCE, '--network', 'testnet', '--build-only'];
const call = ['pay', '--token', NATIVE_TOKEN, '--from', SOURCE, '--recipients', recipients, '--amount', '1'];
try {
  process.stdout.write(execFileSync('stellar', [...invoke, '--', ...call], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }));
} catch (error) {
  if (error.code === 'ENOENT') console.error('stellar-cli is not installed');
  process.exit(1);
}
