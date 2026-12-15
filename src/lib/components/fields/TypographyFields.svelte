<!--
  Tipografía de un globo o texto, como la barra de un editor de texto: fuente + tamaño + gestor de fuentes,
  y debajo negrita / cursiva / vertical, alineación (izquierda, centro, derecha, justificado) y color.
  El tooltip de cada icono dice su nombre. Lo comparten globos y textos.
-->
<script lang="ts">
  import { editor } from '../../model/store.svelte';
  import { t } from '../../i18n/index.svelte';
  import { fontFamilies } from '../../render/fonts.svelte';
  import type { BalloonObj, TextObj } from '../../model/types';
  import ColorChip from './ColorChip.svelte';
  import IconBtn from './IconBtn.svelte';
  import IconGroup from './IconGroup.svelte';
  import MiniNumber from './MiniNumber.svelte';
  import MiniSelect from './MiniSelect.svelte';
  import Ribbon from './Ribbon.svelte';

  interface Props {
    o: BalloonObj | TextObj;
    set: (p: Record<string, unknown>, field: string) => void;
    /** Tamaño de texto global que afecta a la página (se avisa si manda sobre este objeto). */
    globalSize?: number;
    /** Mostrar el color del texto (los cuadros de texto lo tienen en su sección de colores). */
    showColor?: boolean;
  }
  let { o, set, globalSize, showColor = true }: Props = $props();
</script>

<Ribbon>
  <MiniSelect icon="type" title={t('insp.font')} min={6} value={o.fontFamily} onchange={(v) => set({ fontFamily: v }, 'font')}>
    {#each fontFamilies() as f}
      <option value={f}>{f}</option>
    {/each}
  </MiniSelect>
  <MiniNumber icon="scale" title={t('insp.fontSize')} value={o.fontSize} min={6} width={3.2} digits={0} onchange={(v) => set({ fontSize: Math.max(6, v) }, 'fs')} />
  <IconBtn icon="fontMgr" title={t('fonts.manage')} onclick={() => (editor.showFonts = true)} />
</Ribbon>
<Ribbon>
  <IconGroup label={t('insp.sec.typography')}>
    <IconBtn glyph="B" style="b" title={t('insp.bold')} active={o.bold} onclick={() => set({ bold: !o.bold }, 'bold')} />
    <IconBtn glyph="I" style="i" title={t('insp.italic')} active={o.italic} onclick={() => set({ italic: !o.italic }, 'italic')} />
    <IconBtn icon="textV" title={t('insp.vertical')} active={!!o.vertical} onclick={() => set({ vertical: !o.vertical }, 'vertical')} />
  </IconGroup>
  <IconGroup label={t('insp.align')}>
    <IconBtn icon="alignL" title={o.vertical ? t('align.top') : t('align.left')} active={o.align === 'left'} onclick={() => set({ align: 'left' }, 'align')} />
    <IconBtn icon="alignC" title={t('align.center')} active={o.align === 'center'} onclick={() => set({ align: 'center' }, 'align')} />
    <IconBtn icon="alignR" title={o.vertical ? t('align.bottom') : t('align.right')} active={o.align === 'right'} onclick={() => set({ align: 'right' }, 'align')} />
    {#if !o.vertical}
      <IconBtn icon="alignJ" title={t('align.justify')} active={o.align === 'justify'} onclick={() => set({ align: 'justify' }, 'align')} />
    {/if}
  </IconGroup>
  {#if showColor}
    <ColorChip icon="textColor" title={t('insp.textColor')} alpha={false} value={o.color} onchange={(v) => set({ color: v }, 'color')} />
  {/if}
</Ribbon>
{#if globalSize}<p class="hint">{t('insp.globalText', { size: Math.round(globalSize) })}</p>{/if}

<style>
  .hint {
    margin: 0;
    font-size: 0.8462rem;
    color: var(--muted);
    line-height: 1.4;
  }
</style>
