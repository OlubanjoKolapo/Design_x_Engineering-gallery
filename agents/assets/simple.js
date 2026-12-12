// @ts-check
// Simple entry page: copy the prompt, download the brief.
import { $$, boot, bindCopy, download, toast } from './shell.js';

/** @param {{ outputFile: string, prompt: string, single: { file: string, text: string } }} data */
export function startSimple(data) {
  boot();
  for (const b of $$('[data-act="copy"]')) bindCopy(b, () => data.prompt, 'Copied prompt');
  for (const b of $$('[data-act="download"]')) b.addEventListener('click', (e) => {
    e.preventDefault();
    download(data.single.text, data.outputFile, 'text/markdown;charset=utf-8');
    toast(`Downloaded ${data.outputFile}`);
  });
}
