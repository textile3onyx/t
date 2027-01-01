import { HERO_MAP } from '../data/heroes';
import { restoreSave, SAVE_VERSION } from './initial';
import { readSave } from './storage';

/**
 * 세이브를 글자로 옮기는 백업 코드. `DKB.압축 여부.검사값.내용` 꼴이다.
 * 남이 준 코드일 수도 있으므로 내용은 데이터로만 읽고, 게임에 들어갈 때는 언제나 `restoreSave`의 필드 검사를 거친다.
 */
const MARK = 'DKB';
/** 이보다 긴 코드나 내용은 세이브가 아니다 */
const MAX_CODE = 2_000_000;
const MAX_BYTES = 8_000_000;

export interface Backup {
  /** 그대로 저장소에 넣을 글 */
  raw: string;
  name: string;
  level: number;
  stage: number;
  heroes: number;
  /** 마지막으로 저장된 시각 */
  at: number;
}

export type BackupError = 'format' | 'broken' | 'newer';
export const BACKUP_ERROR: Record<BackupError, string> = {
  format: '백업 코드가 아닙니다. DKB로 시작하는 글을 통째로 붙여 넣어 주세요.',
  broken: '코드 일부가 빠졌거나 바뀌었습니다. 처음부터 끝까지 다시 복사해 주세요.',
  newer: '더 새로운 버전에서 만든 코드입니다. 새로고침한 뒤 다시 불러와 주세요.',
};

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});

function crc(bytes: Uint8Array): string {
  let c = 0xffffffff;
  for (const b of bytes) c = (TABLE[(c ^ b) & 255] ?? 0) ^ (c >>> 8);
  return ((c ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0');
}

function toText(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function toBytes(text: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
}

/** 흘려 읽으며 너무 커지면 멈춘다. 작은 코드가 끝없이 풀려 나오는 일을 막는다. */
async function drain(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const reader = stream.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_BYTES) {
      await reader.cancel();
      throw new Error('too large');
    }
    parts.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

const zips = () => typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';

/** 저장된 글을 백업 코드로 만든다. 압축을 모르는 옛 브라우저에서는 그대로 옮겨 적는다. */
export async function encodeBackup(raw: string): Promise<string> {
  const bytes = new TextEncoder().encode(raw);
  const zip = zips();
  const body = zip ? await drain(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'))) : bytes;
  return [MARK, zip ? 'z' : 'p', crc(bytes), toText(body)].join('.');
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** 저장소에 든 글이 세이브인지 보고, 불러오기 전에 보여 줄 내용을 읽는다. */
export function inspectSave(raw: string): Backup | BackupError {
  let saved: unknown;
  try {
    saved = JSON.parse(raw);
  } catch {
    return 'broken';
  }
  if (!isRecord(saved) || !isRecord(saved.state) || typeof saved.version !== 'number' || typeof saved.state.stage !== 'number') return 'broken';
  if (saved.version > SAVE_VERSION) return 'newer';
  const s = restoreSave(saved.state, undefined, saved.version);
  return {
    raw: JSON.stringify({ state: saved.state, version: saved.version }),
    name: s.profile.name, level: s.userLevel, stage: s.stage, at: s.lastSeen,
    heroes: Object.keys(s.heroes).filter((id) => !HERO_MAP.get(id)?.leader).length,
  };
}

export async function decodeBackup(text: string): Promise<Backup | BackupError> {
  // 메신저가 끼워 넣은 줄바꿈과 앞뒤의 다른 글을 걷어 낸다.
  const found = text.length <= MAX_CODE ? /DKB\.([zp])\.([0-9a-f]{8})\.([\w-]+)/.exec(text.replace(/\s+/g, '')) : null;
  if (!found) return 'format';
  const [, kind, sum, body = ''] = found;
  try {
    const packed = toBytes(body);
    const bytes = kind === 'z' ? await drain(new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate'))) : packed;
    return crc(bytes) === sum ? inspectSave(new TextDecoder().decode(bytes)) : 'broken';
  } catch {
    return 'broken';
  }
}

/** 지금 진행을 백업 코드로 만든다. 저장소를 쓸 수 없으면 null */
export async function currentBackup(): Promise<string | null> {
  const raw = readSave();
  return raw ? encodeBackup(raw) : null;
}
