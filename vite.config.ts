import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/** public/sprites/의 시트를 확장자와 상관없이 찾는다. 이름만 맞으면 png·jpg·webp 어느 것이든 된다. */
function sheets(): Record<string, string> {
  const dir = fileURLToPath(new URL('./public/sprites', import.meta.url));
  const files = existsSync(dir) ? readdirSync(dir) : [];
  const found: Record<string, string> = {};
  const ids = [
    'bg_night', 'heroes_sheet', 'monsters_sheet', 'smear_vfx', 'forge_props', 'gear_icons',
    'allies_sheet', 'item_icons', 'bosses_sheet', 'yokai_wild', 'yokai_haunt', 'allies_ur', 'allies_ssr',
    'bg_frost', 'bg_fungal', 'bg_cathedral', 'bg_abyss',
  ];
  for (const id of ids) {
    const file = files.find((f) => f.toLowerCase().startsWith(id) && /\.(png|jpe?g|webp)$/i.test(f));
    if (file) found[id] = file;
  }
  return found;
}

export default defineConfig({
  // GitHub Pages 하위 경로(/<repo>/)와 로컬 파일 배포 모두에서 동작하도록 상대 경로를 쓴다.
  base: './',
  define: { __SHEETS__: JSON.stringify(sheets()) },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 900,
    // 두 게임을 한 번에 빌드한다. 《대첩전기》는 /daecheop/ 아래에 따로 열린다.
    rolldownOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        daecheop: fileURLToPath(new URL('./daecheop/index.html', import.meta.url)),
      },
    },
  },
});
