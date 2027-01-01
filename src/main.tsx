import '@fontsource-variable/noto-serif-kr';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { heroSheets } from './render/sprites';
import { loadSheets } from './render/spriteAssets';
import { useGame } from './store/gameStore';

const root = document.getElementById('root');
if (!root) throw new Error('#root 요소가 없습니다.');
// 그림이 준비된 뒤에 연다. 먼저 열면 대체 도트가 잠깐 보였다가 바뀐다. 지금 덱에 선 동료의 그림도 함께 기다린다.
void loadSheets(heroSheets(useGame.getState().presets.stage.heroes)).then(() => createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
));
