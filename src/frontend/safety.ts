import { resolveAcuteSafety } from '../../supabase/functions/_shared/quickscan/safety239';
import type { Answers } from '../lib/quickscan';
import { html } from './shared';
export function safetyBlock(answers: Answers) {
  const safety = resolveAcuteSafety(answers);
  if (!safety.blocked) return '';
  return html`<aside class="acute-safety" role="alert" aria-live="assertive" aria-atomic="true"><h2><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3 2 21h20L12 3Z M12 9v5 M12 17v1"></path></svg>${safety.title}</h2><p>${safety.intro}</p><ul>${safety.steps.map(step => html`<li>${step}</li>`)}</ul><p class="acute-safety__emergency">${safety.emergency}</p><p class="acute-safety__status">${safety.status}</p></aside>`;
}