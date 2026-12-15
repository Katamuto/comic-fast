<!--
  Panel de propiedades del objeto seleccionado (o de la página si no hay selección). Es solo formularios: cada campo llama a editor.patch().
  Diseño compacto «de editor de texto»: cada sección (InspSection) contiene barras de controles (Ribbon) con botones de icono,
  campos con icono y deslizadores en línea; el nombre de cada control está en su tooltip. La densidad (normal / compacta /
  mínima, app/density.ts) cambia las medidas mediante las variables --d-* de app.css.
-->
<script lang="ts">
  import { editor } from '../../model/store.svelte';
  import { type PanelShape } from '../../model/types';
  import { scaleLayers } from '../../model/geometry';
  import { pageInfo } from '../../model/style';
  import { imageEditor } from '../../app/imageEditor.svelte';
  import { importSvgOutline } from '../../io/fileActions';
  import BlendField from '../fields/BlendField.svelte';
  import ColorChip from '../fields/ColorChip.svelte';
  import FillRow from '../fields/FillRow.svelte';
  import IconBtn from '../fields/IconBtn.svelte';
  import MiniNumber from '../fields/MiniNumber.svelte';
  import MiniRange from '../fields/MiniRange.svelte';
  import MiniSelect from '../fields/MiniSelect.svelte';
  import Ribbon from '../fields/Ribbon.svelte';
  import { t, LANGUAGES } from '../../i18n/index.svelte';
  import LayersPanel from './LayersPanel.svelte';
  import ImageFxEditor from '../fields/ImageFxEditor.svelte';
  import { listPatterns, listTextures, usesSeed } from '../../render/patterns';
  import TextEdit from '../fields/TextEdit.svelte';
  import TypographyFields from '../fields/TypographyFields.svelte';
  import InspSection from './InspSection.svelte';
  import { uiSizes } from '../../app/uiSizes.svelte';
  import { sideMargins } from '../../model/layout';
  import { TAIL_STYLES } from '../../render/balloon';
  import { patternName } from '../../render/patternNames.svelte';

  const o = $derived(editor.single);

  /** Cambia propiedades del objeto seleccionado; los cambios seguidos de un mismo campo se fusionan. */
  function set(p: Record<string, unknown>, field: string) {
    if (o) editor.patch([o.id], p, `insp:${o.id}:${field}`);
  }

  /** Tamaño de texto global que afecta a esta página (si lo hay). */
  const gText = $derived(pageInfo(editor.doc, editor.pageIndex).globals?.textSize);

  /** Cambia el tamaño; en una viñeta, sus imágenes lo acompañan. */
  function setSize(w: number, h: number, field: string) {
    if (!o) return;
    if (o.type === 'panel') editor.patch([o.id], { w, h, layers: scaleLayers($state.snapshot(o.layers) as typeof o.layers, w / o.w, h / o.h) }, `insp:${o.id}:${field}`);
    else set({ w, h }, field);
  }

  const BALLOON_STYLES = ['speech', 'thought', 'shout', 'whisper', 'caption', 'jagged', 'rounded', 'scallop', 'blob', 'angular', 'impact', 'serrated'] as const;

  /** Otros globos de la página a los que se puede enlazar el seleccionado. */
  const linkChoices = $derived(
    o && o.type === 'balloon'
      ? editor.page.objects.filter((x) => x.type === 'balloon' && x.id !== o.id)
      : []
  );
  function setLink(to: string, mode: 'tail' | 'merge') {
    set({ link: to ? { to, mode } : undefined }, 'link');
  }
</script>

<section class="inspector" aria-label={t('insp.title')} style:height={uiSizes.insp !== null ? `${uiSizes.insp}px` : undefined} style:max-height={uiSizes.insp !== null ? 'none' : undefined}>
  {#if o}
    <div class="head">
      <h3>{t(`obj.${o.type}`)}</h3>
      <IconBtn icon={o.locked ? 'lock' : 'unlock'} title={`${t('insp.lock')}: ${t('insp.lockHint')}`} active={o.locked === true} onclick={() => editor.setLocked([o.id], !o.locked)} />
    </div>

    <!-- Común a todos los objetos: posición, tamaño y giro en una sola barra -->
    <InspSection id="common.position" title={t('insp.sec.position')} icon="grid">
      <Ribbon>
        <MiniNumber glyph="X" title="X" value={o.x} onchange={(v) => set({ x: v }, 'x')} />
        <MiniNumber glyph="Y" title="Y" value={o.y} onchange={(v) => set({ y: v }, 'y')} />
        <MiniNumber icon="widthW" title={t('insp.w')} value={o.w} min={12} onchange={(v) => setSize(Math.max(12, v), o.h, 'w')} />
        <MiniNumber icon="heightH" title={t('insp.h')} value={o.h} min={12} onchange={(v) => setSize(o.w, Math.max(12, v), 'h')} />
        <MiniNumber icon="rotate" title={t('insp.rotation')} value={o.rotation} onchange={(v) => set({ rotation: v }, 'rotation')} />
        {#if editor.styleMode && editor.layout.book}
          <MiniSelect icon="pages" title={t('insp.only')} value={o.only ?? ''} onchange={(v) => set({ only: v || undefined }, 'only')}>
            <option value="">{t('insp.onlyAll')}</option>
            <option value="left">{t('insp.onlyLeft')}</option>
            <option value="right">{t('insp.onlyRight')}</option>
          </MiniSelect>
        {/if}
      </Ribbon>
    </InspSection>

    {#if o.type === 'panel'}
      <InspSection id="panel.shape" title={t('insp.sec.shape')} icon="polygon">
        <Ribbon>
          <MiniSelect icon="panels" title={t('insp.shape')} value={o.shape} onchange={(v) => editor.setShape(o.id, v as PanelShape)}>
            <option value="rect">{t('shape.rect')}</option>
            <option value="ellipse">{t('shape.ellipse')}</option>
            <option value="poly">{t('shape.poly')}</option>
          </MiniSelect>
          <IconBtn icon="upload" title={t('insp.importSvg')} onclick={() => void importSvgOutline('panel')} />
        </Ribbon>
        {#if o.shape === 'poly'}<p class="hint">{t('insp.polyHint')}</p>{/if}
      </InspSection>
      <InspSection id="panel.fill" title={t('insp.sec.fillStroke')} icon="bucket">
        <FillRow title={t('insp.fill')} value={o.fill} onchange={(v) => set({ fill: v }, 'fill')} />
        <Ribbon>
          <ColorChip icon="strokeSq" title={t('insp.stroke')} value={o.stroke} onchange={(v) => set({ stroke: v }, 'stroke')} />
          <MiniNumber icon="lineW" title={t('insp.strokeWidth')} value={o.strokeWidth} min={0} width={3} onchange={(v) => set({ strokeWidth: Math.max(0, v) }, 'sw')} />
          <BlendField value={o.blend} onchange={(v) => set({ blend: v }, 'blend')} />
        </Ribbon>
      </InspSection>
      <InspSection id="panel.layers" title={t('insp.sec.layers')} icon="image">
        <LayersPanel panel={o} />
      </InspSection>
    {:else if o.type === 'image'}
      <InspSection id="image.main" title={t('insp.sec.image')} icon="image">
        <Ribbon>
          <IconBtn icon="flipH" title={t('act.edit.flipH')} active={o.flipH} onclick={() => editor.flip('h')} />
          <IconBtn icon="flipV" title={t('act.edit.flipV')} active={o.flipV} onclick={() => editor.flip('v')} />
          <IconBtn icon="edit" title={t('img.edit')} onclick={() => imageEditor.openCurrent()} />
        </Ribbon>
        <Ribbon>
          <MiniRange icon="drop" title={t('insp.opacity')} value={o.opacity} min={0} max={1} onchange={(v) => set({ opacity: v }, 'opacity')} />
          <BlendField value={o.blend} onchange={(v) => set({ blend: v }, 'blend')} />
        </Ribbon>
      </InspSection>
      <InspSection id="image.fx" title={t('insp.sec.filters')} icon="sliders" open={false}>
        <ImageFxEditor fx={o.fx} onchange={(fx) => set({ fx }, 'fx')} />
      </InspSection>
    {:else if o.type === 'balloon'}
      <InspSection id="balloon.text" title={t('insp.sec.text')} icon="type">
        <TextEdit {o} {set} />
      </InspSection>
      <InspSection id="balloon.font" title={t('insp.sec.typography')} icon="alignL">
        <TypographyFields {o} {set} globalSize={gText} />
        {#if o.style !== 'caption' && o.style !== 'jagged' && o.style !== 'shout' && o.style !== 'impact' && !o.vertical}
          <Ribbon>
            <MiniRange icon="inset" title={t('insp.textMargin')} value={o.textMargin ?? 6} min={0} max={40} step={1} onchange={(v) => set({ textMargin: v }, 'tm')} />
          </Ribbon>
        {/if}
      </InspSection>
      <InspSection id="balloon.style" title={t('insp.sec.shape')} icon="balloon">
        <Ribbon>
          <MiniSelect icon="balloon" title={t('insp.style')} value={o.style} onchange={(v) => set({ style: v }, 'style')}>
            {#each BALLOON_STYLES as id}
              <option value={id}>{t(`balloon.style.${id}`)}</option>
            {/each}
            {#if o.style === 'custom'}<option value="custom">{t('balloon.style.custom')}</option>{/if}
          </MiniSelect>
          <IconBtn icon="upload" title={t('insp.importSvg')} onclick={() => void importSvgOutline('balloon')} />
        </Ribbon>
        {#if o.style === 'custom'}<p class="hint">{t('insp.customHint')}</p>{/if}
        {#if o.style === 'serrated'}
          <Ribbon>
            <MiniRange icon="heightH" title={t('insp.toothLen')} value={o.toothLen ?? 0.09} min={0.03} max={0.3} step={0.01} onchange={(v) => set({ toothLen: v }, 'tl')} />
            <MiniRange icon="widthW" title={t('insp.toothWidth')} value={o.toothWidth ?? 0.1} min={0.04} max={0.4} step={0.01} onchange={(v) => set({ toothWidth: v }, 'tww')} />
          </Ribbon>
        {/if}
      </InspSection>
      <InspSection id="balloon.fill" title={t('insp.sec.fillStroke')} icon="bucket">
        <FillRow title={t('insp.balloonFill')} value={o.fill} onchange={(v) => set({ fill: v }, 'fill')} />
        <Ribbon>
          <ColorChip icon="strokeSq" title={t('insp.stroke')} value={o.stroke} onchange={(v) => set({ stroke: v }, 'stroke')} />
          <MiniNumber icon="lineW" title={t('insp.strokeWidth')} value={o.strokeWidth} min={0} width={3} onchange={(v) => set({ strokeWidth: Math.max(0, v) }, 'sw')} />
        </Ribbon>
      </InspSection>
      {#if TAIL_STYLES.includes(o.style)}
        <InspSection id="balloon.tail" title={t('insp.tail')} icon="tailW" open={false}>
          <Ribbon>
            <MiniRange icon="tailW" title={t('insp.tailWidth')} value={o.tailWidth ?? 1} min={0.1} max={3} step={0.05} onchange={(v) => set({ tailWidth: v }, 'tw')} />
            <MiniRange icon="curve" title={t('insp.tailCurve')} value={o.tailCurve ?? 0} min={-1} max={1} step={0.02} onchange={(v) => set({ tailCurve: v }, 'tc')} />
            <IconBtn icon="undo" title={t('insp.tailReset')} onclick={() => set({ tailWidth: 1, tailCurve: 0 }, 'tail-reset')} />
            <IconBtn icon="fit" title={t('insp.tailOriginReset')} onclick={() => set({ tailOx: 0, tailOy: 0 }, 'tail-origin')} />
          </Ribbon>
          <p class="hint">{t('insp.tailHint')}</p>
        </InspSection>
      {/if}
      {#if linkChoices.length > 0 || o.link}
        <InspSection id="balloon.link" title={t('insp.link')} icon="link" open={false}>
          <Ribbon>
            <MiniSelect icon="link" title={t('insp.linkTo')} value={o.link?.to ?? ''} onchange={(v) => setLink(v, o.link?.mode ?? 'tail')}>
              <option value="">{t('insp.linkNone')}</option>
              {#each linkChoices as b, i (b.id)}
                <option value={b.id}>{i + 1}. {b.type === 'balloon' ? b.text.slice(0, 24) : ''}</option>
              {/each}
            </MiniSelect>
            {#if o.link}
              <MiniSelect icon="merge" title={t('insp.linkMode')} value={o.link.mode} onchange={(v) => setLink(o.link!.to, v as 'tail' | 'merge')}>
                <option value="tail">{t('insp.linkTail')}</option>
                <option value="merge">{t('insp.linkMerge')}</option>
              </MiniSelect>
            {/if}
          </Ribbon>
          {#if o.link}<p class="hint">{t('insp.linkHint')}</p>{/if}
        </InspSection>
      {/if}
    {:else if o.type === 'text'}
      <InspSection id="text.text" title={t('insp.sec.text')} icon="type">
        <TextEdit {o} {set} />
      </InspSection>
      <InspSection id="text.font" title={t('insp.sec.typography')} icon="alignL">
        <TypographyFields {o} {set} globalSize={o.role ? undefined : gText} showColor={false} />
        <Ribbon>
          <MiniSelect icon="role" title={t('insp.textRole')} value={o.role ?? 'normal'} onchange={(v) => set({ role: v === 'normal' ? undefined : v }, 'role')}>
            <option value="normal">{t('role.normal')}</option>
            <option value="title">{t('role.title')}</option>
            <option value="sfx">{t('role.sfx')}</option>
          </MiniSelect>
        </Ribbon>
      </InspSection>
      <InspSection id="text.colors" title={t('insp.sec.colors')} icon="textColor">
        <FillRow
          icon="textColor"
          title={t('insp.color')}
          value={o.fill ?? o.color}
          plain
          onchange={(v) => (typeof v === 'string' ? set({ color: v, fill: undefined }, 'color') : set({ fill: v }, 'tfill'))}
        />
        <Ribbon>
          <ColorChip icon="strokeSq" title={t('insp.outline')} value={o.outline} onchange={(v) => set({ outline: v }, 'outline')} />
          <MiniNumber icon="lineW" title={t('insp.outlineWidth')} value={o.outlineWidth} min={0} width={3} onchange={(v) => set({ outlineWidth: Math.max(0, v) }, 'ow')} />
        </Ribbon>
      </InspSection>
      <InspSection id="text.warp" title={t('insp.warp')} icon="warp" open={false}>
        <Ribbon>
          <MiniSelect
            icon="warp"
            title={t('insp.warp')}
            value={o.warp?.kind ?? 'none'}
            onchange={(k) => set({ warp: k === 'none' ? undefined : { kind: k, amount: o.warp?.amount || 50 } }, 'warp')}
          >
            <option value="none">{t('warp.none')}</option>
            <option value="arc">{t('warp.arc')}</option>
            <option value="wave">{t('warp.wave')}</option>
            <option value="bulge">{t('warp.bulge')}</option>
            <option value="perspective">{t('warp.perspective')}</option>
          </MiniSelect>
          {#if o.warp}
            <MiniRange icon="sliders" title={t('insp.warpAmount')} value={o.warp.amount} min={-100} max={100} step={1} onchange={(v) => set({ warp: { kind: o.warp!.kind, amount: v } }, 'warpAmt')} />
          {/if}
        </Ribbon>
        {#if o.warp && o.vertical}<p class="hint">{t('warp.verticalHint')}</p>{/if}
      </InspSection>
    {:else if o.type === 'pattern'}
      <InspSection id="pattern.main" title={t('insp.sec.pattern')} icon="texture">
        <Ribbon>
          <MiniSelect icon="texture" title={t('insp.kind')} value={o.kind} onchange={(v) => set({ kind: v }, 'kind')}>
            <optgroup label={t('res.tab.patterns')}>
              {#each listPatterns() as p (p.kind)}
                <option value={p.kind}>{patternName(p.kind)}</option>
              {/each}
            </optgroup>
            <optgroup label={t('res.tab.textures')}>
              {#each listTextures() as p (p.kind)}
                <option value={p.kind}>{patternName(p.kind)}</option>
              {/each}
            </optgroup>
          </MiniSelect>
        </Ribbon>
        <Ribbon>
          <MiniRange icon="scale" title={t('insp.scale')} value={o.scale} min={0.3} max={4} onchange={(v) => set({ scale: v }, 'scale')} />
          {#if usesSeed(o.kind)}
            <MiniRange icon="sliders" title={t('insp.amount')} value={o.amount ?? 0.5} min={0} max={1} onchange={(v) => set({ amount: v }, 'amount')} />
            <IconBtn icon="dice" title={t('insp.vary')} onclick={() => set({ seed: (o.seed ?? 0) + 1 }, 'seed')} />
          {/if}
        </Ribbon>
      </InspSection>
      <InspSection id="pattern.colors" title={t('insp.sec.colors')} icon="brush">
        <Ribbon>
          <ColorChip icon="brush" title={t('insp.color')} value={o.color} onchange={(v) => set({ color: v }, 'color')} />
          <ColorChip icon="bucket" title={t('insp.fill')} value={o.bg} optional onchange={(v) => set({ bg: v }, 'bg')} />
        </Ribbon>
      </InspSection>
      <InspSection id="pattern.look" title={t('insp.sec.appearance')} icon="drop">
        <Ribbon>
          <MiniRange icon="drop" title={t('insp.opacity')} value={o.opacity} min={0} max={1} onchange={(v) => set({ opacity: v }, 'opacity')} />
          <BlendField value={o.blend} onchange={(v) => set({ blend: v }, 'blend')} />
        </Ribbon>
      </InspSection>
    {/if}
    <InspSection id="distort" title={t('insp.distort')} icon="distort" open={false}>
      <Ribbon>
        <MiniRange icon="distort" title={t('insp.distortAmount')} value={o.distort?.amount ?? 0} min={0} max={40} step={0.5} onchange={(v) => set({ distort: v > 0 ? { amount: v, size: o.distort?.size ?? 40 } : undefined }, 'distort')} />
        {#if o.distort}
          <MiniRange icon="scale" title={t('insp.distortSize')} value={o.distort.size} min={6} max={200} step={1} onchange={(v) => set({ distort: { amount: o.distort!.amount, size: v } }, 'distortSize')} />
        {/if}
      </Ribbon>
    </InspSection>
  {:else if editor.selection.length > 1}
    <h3>{t('insp.multi')}</h3>
    <p class="hint">{t('insp.multiHint', { n: editor.selection.length })}</p>
  {:else if editor.styleMode}
    <h3>{t('insp.styleTitle')}</h3>
    <p class="hint">{t('insp.styleHint')}</p>
    {#if editor.layout.book}
      <Ribbon>
        <MiniSelect icon="pages" title={t('insp.styleSide')} value={editor.styleSide} onchange={(v) => (editor.styleSide = v as 'left' | 'right')}>
          <option value="right">{t('layout.right')}</option>
          <option value="left">{t('layout.left')}</option>
        </MiniSelect>
        <IconBtn glyph="#" title={t('insp.addNumbers')} onclick={() => editor.addPageNumbers()} />
      </Ribbon>
      <p class="hint">{t('insp.styleSideHint')}</p>
    {/if}
  {:else}
    {@const lay = editor.layout}
    {@const m = sideMargins(lay, editor.side)}
    <div class="head">
      <h3>{t('insp.page', { n: editor.pageIndex + 1 })}</h3>
      {#if editor.side}<span class="badge">{editor.side === 'left' ? t('layout.leftShort') : t('layout.rightShort')}</span>{/if}
      <ColorChip icon="bucket" title={t('insp.pageBg')} alpha={false} value={editor.page.background} onchange={(v) => editor.setBackground(v)} />
    </div>
    <InspSection id="page.layout" title={t('insp.sec.layout')} icon="grid">
      <p class="hint">
        {t('insp.layoutInfo', { ppi: lay.ppi, w: Math.round((editor.doc.pageW / 150) * 254) / 10, h: Math.round((editor.doc.pageH / 150) * 254) / 10 })}
      </p>
      <p class="hint">
        {t('insp.layoutMargins', { t: Math.round((m.top / 150) * 254) / 10, b: Math.round((m.bottom / 150) * 254) / 10, l: Math.round((m.left / 150) * 254) / 10, r: Math.round((m.right / 150) * 254) / 10, bleed: Math.round((lay.bleed / 150) * 254) / 10, gutter: Math.round((lay.gutter / 150) * 254) / 10 })}
      </p>
      <Ribbon>
        <IconBtn icon="sliders" title={t('act.page.layout')} onclick={() => (editor.showLayout = true)} />
        {#if lay.book && editor.partner !== null}
          <IconBtn icon="pages" title={t('act.view.spread')} active={editor.spread} onclick={() => { editor.spread = !editor.spread; setTimeout(() => editor.fitView?.(), 0); }} />
        {/if}
        <IconBtn icon="download" title={t('act.file.exportPrint')} onclick={() => (editor.showExport = true)} />
      </Ribbon>
    </InspSection>
    <InspSection id="page.text" title={t('insp.sec.language')} icon="globe" open={false}>
      <Ribbon>
        <MiniSelect icon="globe" title={t('insp.textLang')} value={editor.doc.textLang ?? ''} onchange={(v) => editor.setTextLang(v)}>
          <option value="">{t('insp.textLangAuto')}</option>
          {#each LANGUAGES as l (l.code)}
            <option value={l.code} lang={l.code}>{l.name}</option>
          {/each}
        </MiniSelect>
      </Ribbon>
      <p class="hint">{t('insp.textLangHint')}</p>
    </InspSection>
  {/if}
</section>

<style>
  .inspector {
    flex: none;
    max-height: 58%;
    overflow-y: auto;
    padding: var(--d-pad) var(--d-pad) calc(var(--d-pad) * 1.2);
    border-top: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    gap: calc(var(--d-gap) * 1.4);
  }
  h3 {
    margin: 0;
    font-size: 0.9231rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--muted);
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.6154rem;
  }
  .badge {
    padding: 0.05rem 0.5rem;
    border-radius: 1rem;
    background: var(--sel);
    color: #fff;
    font-size: 0.7692rem;
    font-weight: 700;
  }
  .hint {
    margin: 0;
    font-size: 0.8462rem;
    color: var(--muted);
    line-height: 1.35;
  }
  /* Densidad mínima: las explicaciones largas se ocultan (los tooltips de los iconos siguen ahí). */
  :global(:root[data-density='minimal']) .hint {
    display: none;
  }
</style>
