/** What measures the app is as heavy as half of it: loaded with it, it would delay the first screen on a slow connection. */
const DELAY_MS = 2000;

/** Runs the task two seconds after the page is loaded. Answers how to give it up. */
export function afterPageLoad(task: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const schedule = () => {
    timer = setTimeout(task, DELAY_MS);
  };

  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, { once: true });

  return () => {
    window.removeEventListener('load', schedule);
    clearTimeout(timer);
  };
}
