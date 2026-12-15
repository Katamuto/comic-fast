<!--
  Formato por partes del texto de un globo o cuadro de texto, en una barra compacta: negrita, cursiva, subrayado,
  tachado, quitar formato, color y fuente. Se aplica a la selección del cuadro de texto (la recuerda aunque el foco
  cambie); sin selección, a todo el texto. El borde se resalta cuando hay una selección.
-->
<script lang="ts">
  import { editor } from '../../model/store.svelte';
  import { t } from '../../i18n/index.svelte';
  import { fontFamilies } from '../../render/fonts.svelte';
  import { commonValue } from '../../render/richText';
  import type { BalloonObj, TextObj } from '../../model/types';
  import ColorChip from './ColorChip.svelte';
  import IconBtn from './IconBtn.svelte';
  import IconGroup from './IconGroup.svelte';
  import MiniSelect from './MiniSelect.svelte';
  import Ribbon from './Ribbon.svelte';

  let { o }: { o: BalloonObj | TextObj } = $props();

  const range = $derived.by(() => {
    const s = editor.textSel;
    const len = o.text.length;
    if (s && s.id === o.id && s.to > s.from) return { from: Math.min(s.from, len), to: Math.min(s.to, len), partial: true };
    return { from: 0, to: len, partial: false };
  });
  const val = <K extends 'bold' | 'italic' | 'underline' | 'strike' | 'color' | 'fontFamily'>(k: K) => commonValue(o.spans, o.text.length, o, range.from, range.to, k);
</script>

<div class="rich" class:partial={range.partial} role="group" aria-label={t('rich.title')} title={range.partial ? t('rich.onSelection') : t('rich.onAll')}>
  <Ribbon>
    <IconGroup label={t('rich.title')}>
      <IconBtn keepFocus glyph="B" style="b" title={`${t('insp.bold')} (Ctrl+B)`} active={val('bold') === true} onclick={() => editor.formatText({ toggle: 'bold' })} />
      <IconBtn keepFocus glyph="I" style="i" title={`${t('insp.italic')} (Ctrl+I)`} active={val('italic') === true} onclick={() => editor.formatText({ toggle: 'italic' })} />
      <IconBtn keepFocus glyph="U" style="u" title={`${t('rich.underline')} (Ctrl+U)`} active={val('underline') === true} onclick={() => editor.formatText({ toggle: 'underline' })} />
      <IconBtn keepFocus glyph="S" style="s" title={t('rich.strike')} active={val('strike') === true} onclick={() => editor.formatText({ toggle: 'strike' })} />
      <IconBtn keepFocus icon="eraser" title={t('rich.clear')} onclick={() => editor.formatText({ clear: true })} />
    </IconGroup>
    <ColorChip icon="textColor" title={t('rich.color')} alpha={false} value={val('color') ?? o.color} onchange={(v) => editor.formatText({ set: { color: v } })} />
    <MiniSelect icon="type" title={t('insp.font')} min={5} value={val('fontFamily') ?? ''} onchange={(v) => editor.formatText({ set: { fontFamily: v || undefined } })}>
      <option value="">{val('fontFamily') === undefined ? t('rich.mixed') : ''}</option>
      {#each fontFamilies() as f}
        <option value={f}>{f}</option>
      {/each}
    </MiniSelect>
  </Ribbon>
</div>

<style>
  .rich {
    padding: calc(var(--d-gap) * 0.8);
    border: 1px solid var(--border);
    border-radius: var(--radius);
  }
  .rich.partial {
    border-color: var(--sel);
  }
</style>
