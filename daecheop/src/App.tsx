import { useEffect, useState } from 'react';
import { BATTLES, battleDef } from './data/campaign';
import { setSound } from './core/sound';
import { useSave } from './store/save';
import { BattleScreen } from './screens/BattleScreen';
import { Briefing } from './screens/Briefing';
import { Campaign } from './screens/Campaign';
import { Epilogue } from './screens/Epilogue';
import { Title } from './screens/Title';

type Screen =
  | { at: 'title' }
  | { at: 'campaign' }
  | { at: 'briefing'; id: string }
  | { at: 'battle'; id: string }
  | { at: 'epilogue'; id: string };

/** 주소에 ?b=전장id 를 붙이면 그 전장으로 바로 들어간다(확인용). */
function first(): Screen {
  const id = new URLSearchParams(location.search).get('b');
  return id && BATTLES.some((b) => b.id === id) ? { at: 'battle', id } : { at: 'title' };
}

export function App() {
  const [screen, setScreen] = useState<Screen>(first);
  const sound = useSave((s) => s.settings.sound);
  useEffect(() => setSound(sound), [sound]);

  let body;
  switch (screen.at) {
    case 'title':
      body = <Title onStart={() => setScreen({ at: 'campaign' })} />;
      break;
    case 'campaign':
      body = <Campaign onBack={() => setScreen({ at: 'title' })} onPick={(id) => setScreen({ at: 'briefing', id })} />;
      break;
    case 'briefing':
      body = (
        <Briefing
          def={battleDef(screen.id)}
          onBack={() => setScreen({ at: 'campaign' })}
          onStart={() => setScreen({ at: 'battle', id: screen.id })}
        />
      );
      break;
    case 'battle':
      body = (
        <BattleScreen
          key={screen.id}
          def={battleDef(screen.id)}
          onExit={() => setScreen({ at: 'campaign' })}
          onWon={() => setScreen({ at: 'epilogue', id: screen.id })}
        />
      );
      break;
    case 'epilogue':
      body = (
        <Epilogue
          def={battleDef(screen.id)}
          onList={() => setScreen({ at: 'campaign' })}
          onNext={(id) => setScreen({ at: 'briefing', id })}
        />
      );
      break;
  }
  return (
    <div className="mx-auto h-dvh w-full max-w-[430px] overflow-hidden bg-ink-900 shadow-[0_0_0_1px_var(--color-ink-700)]">
      {body}
    </div>
  );
}
