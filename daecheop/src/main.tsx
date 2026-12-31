import '@fontsource-variable/noto-serif-kr';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { Gallery } from './components/Gallery';

const root = document.getElementById('root');
if (!root) throw new Error('#root 요소가 없습니다.');
// 주소에 ?gallery를 붙이면 도트 그림을 한눈에 늘어놓는다(개발용).
const gallery = new URLSearchParams(location.search).has('gallery');
createRoot(root).render(<StrictMode>{gallery ? <Gallery /> : <App />}</StrictMode>);
