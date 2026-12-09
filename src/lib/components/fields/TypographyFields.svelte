<!--
  Tipografía de un globo o texto: fuente (+ gestor de fuentes), tamaño, alineación y negrita/cursiva/vertical.
  Lo comparten ambos para que se vean y se comporten igual.
-->
<script lang="ts">
  import { editor } from '../../model/store.svelte';
  import { t } from '../../i18n/index.svelte';
  import { fontFamilies } from '../../render/fonts.svelte';
  import type { BalloonObj, TextObj } from '../../model/types';
  import NumberField from './NumberField.svelte';

  interface Props {
    o: BalloonObj | TextObj;
    set: (p: Record<string, unknown>, field: string) => void;
    /** Tamaño de texto global que afecta a la página (se avisa si manda sobre este objeto). */
    globalSize?: number;
  }
  let { o, set, globalSize }: Props = $props();
</script>

<div class="fontrow">
  <label class="block">
    <span>{t('insp.font')}</span>
    <select value={o.fontFamily} onchange={(e) => set({ fontFamily: e.currentTarget.value }, 'font')}>
      {#each fontFamilies() as f}
        <option value={f}>{f}</option>
      {/each}
    </select>
  </label>
  <button type="button" class="fontbtn" title={t('fonts.manage')} onclick={() => (editor.showFonts = true)}>{t('fonts.manage')}</button>
</div>
<div class="grid2">
  <NumberField label={t('insp.fontSize')} value={o.fontSize} min={6} onchange={(v) => set({ fontSize: Math.max(6, v) }, 'fs')} />
  <label class="block">
    <span>{t('insp.align')}</span>
    <select value={o.align} onchange={(e) => set({ align: e.currentTarget.value }, 'align')}>
      <option value="left">{o.vertical ? t('align.top') : t('align.left')}</option>
      <option value="center">{t('align.center')}</option>
      <option value="right">{o.vertical ? t('align.bottom') : t('align.right')}</option>
      {#if !o.vertical}<option value="justify">{t('align.justify')}</option>{/if}
    </select>
  </label>
</div>
{#if globalSize}<p class="hint">{t('insp.globalText', { size: Math.round(globalSize) })}</p>{/if}
<div class="checks">
  <label><input type="checkbox" checked={o.bold} onchange={(e) => set({ bold: e.currentTarget.checked }, 'bold')} /> {t('insp.bold')}</label>
  <label><input type="checkbox" checked={o.italic} onchange={(e) => set({ italic: e.currentTarget.checked }, 'italic')} /> {t('insp.italic')}</label>
  <label><input type="checkbox" checked={!!o.vertical} onchange={(e) => set({ vertical: e.currentTarget.checked }, 'vertical')} /> {t('insp.vertical')}</label>
</div>

<style>
  .fontrow {
    display: flex;
    align-items: flex-end;
    gap: 0.5rem;
  }
  .fontrow .block {
    flex: 1;
    min-width: 0;
  }
  .fontbtn {
    flex: none;
    padding: 0.2rem 0.6rem;
    font-size: 0.9231rem;
  }
  .grid2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.6154rem;
  }
  .block {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 0.9231rem;
    color: var(--muted);
  }
  .block select {
    color: var(--text);
    width: 100%;
  }
  .checks {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem 1.0769rem;
    font-size: 0.9231rem;
  }
  .checks label {
    display: flex;
    align-items: center;
    gap: 0.3077rem;
  }
  .hint {
    margin: 0;
    font-size: 0.9231rem;
    color: var(--muted);
    line-height: 1.4;
  }
</style>
