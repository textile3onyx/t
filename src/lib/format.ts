import { MAX_VALUE, safe } from './math';

export type UnitMode = 'alpha' | 'korean';

const KOREAN_UNITS = ['', '만', '억', '조', '경', '해', '자', '양', '구', '간', '정', '재', '극'];

let currentMode: UnitMode = 'alpha';

/** 전투 Canvas처럼 React 밖에서 쓰는 표기 단위. 설정이 바뀔 때 스토어가 맞춰 준다. */
export function setUnitMode(mode: UnitMode): void {
  currentMode = mode;
}

/** 0 → A, 25 → Z, 26 → AA, 27 → AB … */
export function alphaUnit(index: number): string {
  let n = index;
  let out = '';
  do {
    out = String.fromCharCode(65 + (n % 26)) + out;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return out;
}

function scaled(value: number, step: number, unit: string): string {
  // 반올림으로 자릿수가 넘어가는 값(999.999 → 1000)은 호출부에서 다음 단위로 올린다.
  if (value >= 1000) return Math.round(value).toLocaleString('en-US') + unit;
  const digits = step === 1000 || value < 100 ? 2 : 1;
  return value.toFixed(digits) + unit;
}

export function formatNumber(input: number, mode: UnitMode = currentMode): string {
  const n = safe(input);
  if (n < 0) return '-' + formatNumber(-n, mode);
  if (n >= MAX_VALUE) return '∞';
  if (n < 1000) return Math.floor(n + 1e-9).toString();

  const step = mode === 'alpha' ? 1000 : 10000;
  if (n < step) return Math.floor(n).toLocaleString('en-US');

  let tier = Math.floor(Math.log(n) / Math.log(step) + 1e-12);
  let value = n / Math.pow(step, tier);
  // 표시 자릿수에서 반올림했을 때 단위가 넘어가면 한 단계 올린다. (999,999 → 1.00B)
  const rounded = mode === 'alpha' ? Number(value.toFixed(2)) : Math.round(value * 100) / 100;
  if (rounded >= step) {
    tier += 1;
    value = n / Math.pow(step, tier);
  } else if (value < 1) {
    tier -= 1;
    value = n / Math.pow(step, tier);
  }

  if (mode === 'alpha') return scaled(value, step, alphaUnit(tier - 1));
  const unit = KOREAN_UNITS[tier];
  if (unit === undefined) {
    const exp = Math.floor(Math.log10(n));
    return `${(n / Math.pow(10, exp)).toFixed(2)}e${exp}`;
  }
  return scaled(value, step, unit);
}

/** 0.153 → "15.3%" */
export function formatPercent(ratio: number, digits = 1): string {
  const value = safe(ratio) * 100;
  if (Math.abs(value) >= 10000) return formatNumber(value) + '%';
  return `${Number(value.toFixed(digits))}%`;
}

export function formatSigned(n: number, mode?: UnitMode): string {
  return (n >= 0 ? '+' : '-') + formatNumber(Math.abs(n), mode ?? currentMode);
}

export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return m > 0 ? `${h}시간 ${m}분` : `${h}시간`;
  if (m > 0) return s % 60 > 0 ? `${m}분 ${s % 60}초` : `${m}분`;
  return `${s}초`;
}

/** 초를 버리고 시간과 분만 적는다 */
export const formatMinutes = (sec: number): string => (sec < 60 ? '0분' : formatDuration(Math.floor(sec / 60) * 60));
