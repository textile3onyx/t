import { Copy, Download, FolderOpen, RotateCcw, Save } from 'lucide-react';
import { useEffect, useId, useMemo, useState } from 'react';
import { play } from '@/core/sound';
import { stageLabel } from '@/data/stages';
import { BACKUP_ERROR, currentBackup, decodeBackup, inspectSave, type Backup } from '@/store/backup';
import { useGame } from '@/store/gameStore';
import { previousSave, replaceSave } from '@/store/storage';
import { useUi } from '@/store/uiStore';
import { Button } from '../ui/Button';

const when = (ms: number) => new Date(ms).toLocaleString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const label = (b: Backup) => `${b.name || '이름 없는 도깨비'} · Lv.${b.level}`;

const BOX = 'block w-full resize-none rounded-lg bg-soot-950 p-3 text-base leading-snug break-all text-bone shadow-[inset_0_0_0_1px_var(--border-wood)] placeholder:text-bone-mute focus:shadow-[inset_0_0_0_1.5px_#2ce6d8] focus:outline-none';

function swap(raw: string): void {
  if (replaceSave(raw)) return;
  play('error');
  useUi.getState().toast('이 브라우저가 저장을 막았습니다. 사생활 보호 모드라면 일반 창에서 열어 주세요.', 'bad');
}

/** 코드를 붙여 넣거나 파일을 골라 불러온다. 내용을 보여 준 뒤에만 바꾼다. */
export function BackupLoad({ fresh = false }: { fresh?: boolean }) {
  const [text, setText] = useState('');
  const [found, setFound] = useState<Backup | null>(null);
  const [error, setError] = useState<string | null>(null);
  const id = useId();

  useEffect(() => {
    let live = true;
    if (!text.trim()) return;
    void decodeBackup(text).then((r) => {
      if (!live) return;
      setFound(typeof r === 'string' ? null : r);
      setError(typeof r === 'string' ? BACKUP_ERROR[r] : null);
    });
    return () => {
      live = false;
    };
  }, [text]);

  const edit = (v: string) => {
    setText(v);
    setFound(null);
    setError(null);
  };

  return (
    <div>
      <label htmlFor={`${id}-code`} className="text-sm font-bold">백업 코드</label>
      <textarea
        id={`${id}-code`} rows={3} value={text} onChange={(e) => edit(e.target.value)} spellCheck={false} autoCapitalize="off" autoComplete="off"
        placeholder="DKB로 시작하는 코드를 붙여 넣으세요" aria-invalid={error !== null} aria-describedby={`${id}-note`} className={`mt-1.5 ${BOX}`}
      />
      <label className="mt-2 flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[10px] bg-soot-800 text-sm font-bold shadow-[inset_0_0_0_1px_var(--border-wood)] focus-within:shadow-[inset_0_0_0_1.5px_#2ce6d8] hover:bg-soot-700">
        <FolderOpen size={16} aria-hidden="true" />백업 파일 고르기
        <input
          type="file" accept=".txt,text/plain" className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            if (file.size > 2_000_000) return setError(BACKUP_ERROR.format);
            void file.text().then(edit, () => setError('파일을 읽지 못했습니다. 다시 골라 주세요.'));
          }}
        />
      </label>
      <div id={`${id}-note`} role="status" className="mt-2">
        {error && <p className="text-[13px] leading-relaxed text-blood">{error}</p>}
        {found && (
          <div className="rounded-lg bg-soot-950/70 p-3">
            <p className="text-[15px] font-extrabold">{label(found)}</p>
            <p className="mt-0.5 text-[13px] text-bone-dim">스테이지 {stageLabel(found.stage)} · 동료 {found.heroes}명</p>
            <p className="text-[13px] text-bone-dim">{when(found.at)}까지의 기록</p>
            <Button variant="primary" className="mt-2.5 w-full" onClick={() => swap(found.raw)}>이 기록으로 이어 하기</Button>
            {!fresh && <p className="mt-2 text-[13px] leading-relaxed text-bone-dim">지금 기록은 이 기기에 한 벌 남겨 두므로 되돌릴 수 있습니다.</p>}
          </div>
        )}
      </div>
    </div>
  );
}

/** 지금 진행을 코드로 꺼낸다. 복사가 막힌 브라우저에서도 직접 옮길 수 있게 코드를 그대로 보여 준다. */
function BackupMake({ code }: { code: string }) {
  const name = useGame((s) => s.profile.name);
  const toast = useUi((s) => s.toast);
  const id = useId();
  /** 클립보드를 막아 둔 앱 속 브라우저에서는 글을 골라 놓고 옛 방식으로 복사한다. */
  const copySelected = () => {
    const box = document.getElementById(id);
    if (!(box instanceof HTMLTextAreaElement)) return false;
    box.focus({ preventScroll: true });
    box.select();
    return document.execCommand('copy');
  };
  const copy = async () => {
    const done = await navigator.clipboard?.writeText(code).then(() => true, () => false);
    if (done || copySelected()) {
      play('levelup');
      toast('백업 코드를 복사했습니다. 메모장이나 나에게 보내는 메시지에 붙여 두세요.', 'good');
    } else toast('복사가 막혀 있습니다. 선택된 코드를 길게 눌러 복사하세요.', 'bad');
  };
  const file = () => {
    const url = URL.createObjectURL(new Blob([code], { type: 'text/plain' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `도깨비대장간_${name || '백업'}_${new Date().toLocaleDateString('sv-SE')}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  return (
    <div>
      <label htmlFor={id} className="text-sm font-bold">지금까지의 기록</label>
      <textarea id={id} readOnly rows={3} value={code} onFocus={(e) => e.target.select()} className={`mt-1.5 ${BOX}`} />
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Button variant="primary" sfx={null} onClick={() => void copy()}><Copy size={16} aria-hidden="true" />코드 복사</Button>
        <Button onClick={file}><Download size={16} aria-hidden="true" />파일로 저장</Button>
      </div>
      <p className="mt-2 text-[13px] leading-relaxed text-bone-dim">코드를 가진 사람은 누구나 이 기록으로 이어 할 수 있습니다.</p>
    </div>
  );
}

/** 설정의 세이브 백업 */
export function BackupPanel() {
  const at = useGame((s) => s.backupAt);
  const [view, setView] = useState<'make' | 'load' | null>(null);
  const [code, setCode] = useState('');
  const before = useMemo(() => {
    const raw = previousSave();
    const seen = raw ? inspectSave(raw) : null;
    return seen && typeof seen !== 'string' ? seen : null;
  }, []);
  const make = async () => {
    useGame.getState().markBackup();
    const made = await currentBackup();
    if (!made) return useUi.getState().toast('이 브라우저가 저장을 막아 백업을 만들지 못했습니다.', 'bad');
    setCode(made);
    setView('make');
  };
  return (
    <section className="mt-2 oriental-card px-3.5 py-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-bold">세이브 백업</h3>
        <span className={`text-[13px] ${at ? 'text-bone-dim' : 'text-gold'}`}>{at ? `마지막 백업 ${when(at)}` : '아직 백업하지 않았습니다'}</span>
      </div>
      <p className="mt-1 text-[13px] leading-relaxed text-bone-dim">기록은 이 브라우저에만 저장됩니다. 백업해 두면 기록이 지워졌을 때 되살리고, 다른 기기에서도 이어 할 수 있습니다.</p>
      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <Button aria-expanded={view === 'make'} onClick={() => void make()}><Save size={16} aria-hidden="true" />백업 만들기</Button>
        <Button aria-expanded={view === 'load'} onClick={() => setView(view === 'load' ? null : 'load')}><FolderOpen size={16} aria-hidden="true" />불러오기</Button>
      </div>
      {view && <div className="mt-3">{view === 'make' ? <BackupMake code={code} /> : <BackupLoad />}</div>}
      {before && (
        <Button className="mt-2 w-full !text-[13px]" onClick={() => swap(before.raw)}>
          <RotateCcw size={15} className="shrink-0" aria-hidden="true" />불러오기 전으로 되돌리기 ({label(before)})
        </Button>
      )}
    </section>
  );
}
