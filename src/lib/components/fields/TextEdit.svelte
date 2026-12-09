<!--
  Cuadro de texto de un globo o texto + barra de formato por partes. Recuerda la selección del cuadro
  (editor.textSel) para que RichBar y los atajos Ctrl+B/I/U formateen solo esa parte.
-->
<script lang="ts">
  import { editor } from '../../model/store.svelte';
  import { t, i18n } from '../../i18n/index.svelte';
  import type { BalloonObj, TextObj } from '../../model/types';
  import RichBar from './RichBar.svelte';

  interface Props {
    o: BalloonObj | TextObj;
    set: (p: Record<string, unknown>, field: string) => void;
  }
  let { o, set }: Props = $props();

  function trackSel(ta: HTMLTextAreaElement) {
    editor.textSel = { id: o.id, from: ta.selectionStart, to: ta.selectionEnd };
  }
  /** Ctrl+B / I / U sobre la selección del cuadro de texto. */
  function richKey(e: KeyboardEvent) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const k = e.key.toLowerCase();
    const flag = k === 'b' ? 'bold' : k === 'i' ? 'italic' : k === 'u' ? 'underline' : null;
    if (!flag) return;
    e.preventDefault();
    trackSel(e.currentTarget as HTMLTextAreaElement);
    editor.formatText({ toggle: flag });
  }
</script>

<label class="block">
  <span>{t('insp.text')}</span>
  <textarea
    rows="3"
    spellcheck="true"
    lang={editor.doc.textLang || i18n.lang}
    autocorrect="on"
    autocapitalize="sentences"
    value={o.text}
    oninput={(e) => {
      set({ text: e.currentTarget.value }, 'text');
      trackSel(e.currentTarget);
    }}
    onselect={(e) => trackSel(e.currentTarget)}
    onkeyup={(e) => trackSel(e.currentTarget)}
    onmouseup={(e) => trackSel(e.currentTarget)}
    onkeydown={richKey}
  ></textarea>
</label>
<RichBar {o} />

<style>
  .block {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 0.9231rem;
    color: var(--muted);
  }
  textarea {
    color: var(--text);
    width: 100%;
    resize: vertical;
  }
</style>
