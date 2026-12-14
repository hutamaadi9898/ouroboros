import { duringLoad } from './titleLoading';

document.getElementById('startup-retry')!.hidden = true;
const cover = document.querySelector<HTMLImageElement>('#title-art')!;
const fallback = () => {
  cover.onerror = null;
  cover.classList.add('fallback');
  cover.src = import.meta.env.BASE_URL+'assets/pixel/emblem.svg';
};
cover.onerror = fallback;
if (cover.complete && !cover.naturalWidth) fallback();

async function boot() {
  const game = await duringLoad('Opening the box…', () => import('../main'));
  game?.openTitle();
}
void boot();
