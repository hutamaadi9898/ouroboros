const loading = document.getElementById('loading')!;
const status = document.getElementById('loading-copy')!;
const retry = document.querySelector<HTMLButtonElement>('#loading-retry')!;
retry.onclick = () => location.reload();

export async function duringLoad<T>(label:string, task:()=>Promise<T>) {
  loading.hidden = false;
  status.textContent = label;
  let timer:number|undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => reject(new Error('Loading timed out')), 30000);
  });
  try {
    const value = await Promise.race([task(), deadline]);
    loading.hidden = true;
    return value;
  } catch {
    loading.classList.add('failed');
    status.textContent = 'Couldn’t open the game. Check your connection and try again.';
    retry.hidden = false;
    retry.focus({preventScroll:true});
  } finally {
    clearTimeout(timer);
  }
}
