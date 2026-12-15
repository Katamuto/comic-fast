<!--
  Color compacto: icono de su función (relleno, borde, texto…) + muestra de color (selector nativo) + transparencia
  en un deslizador corto. «optional» añade el botón de «sin color».
-->
<script lang="ts">
  import { t } from '../../i18n/index.svelte';
  import { colorAlpha, colorHex, composeColor } from '../../render/color';
  import Icon from '../ui/Icon.svelte';

  interface Props {
    title: string;
    icon?: string;
    /** '#rrggbb', '#rrggbbaa' o 'none'. */
    value: string;
    optional?: boolean;
    alpha?: boolean;
    onchange: (v: string) => void;
  }
  let { title, icon = 'bucket', value, optional = false, alpha = true, onchange }: Props = $props();

  const isNone = $derived(value === 'none');
  const hex = $derived(isNone ? '#ffffff' : colorHex(value));
  const a = $derived(isNone ? 1 : colorAlpha(value));
</script>

<div class="cc" {title}>
  <span class="lead"><Icon name={icon} size={14} /></span>
  <input class="sw" class:none={isNone} type="color" value={hex} aria-label={title} oninput={(e) => onchange(composeColor(e.currentTarget.value, a))} />
  {#if alpha}
    <input
      class="al"
      type="range"
      min="0"
      max="1"
      step="0.01"
      value={a}
      style:--c={hex}
      title={`${t('field.alpha')}: ${Math.round(a * 100)}%`}
      aria-label={`${title} — ${t('field.alpha')}`}
      oninput={(e) => onchange(composeColor(hex, e.currentTarget.valueAsNumber))}
    />
  {/if}
  {#if optional}
    <button type="button" class="nn" class:on={isNone} title={t('field.none')} aria-label={t('field.none')} onclick={() => onchange(isNone ? '#ffffff' : 'none')}>∅</button>
  {/if}
</div>

<style>
  .cc {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    flex: none;
    color: var(--muted);
  }
  .lead {
    display: inline-grid;
    place-items: center;
    min-width: 0.9rem;
  }
  .sw {
    width: calc(var(--d-ctl) * 1.15);
    height: var(--d-ctl);
    padding: 0;
    border: 1px solid var(--border);
    border-radius: 0.3077rem;
    background: none;
  }
  .sw.none {
    opacity: 0.35;
  }
  .al {
    width: 3.4rem;
    height: 0.8rem;
    margin: 0;
    border-radius: 0.3rem;
    appearance: none;
    background:
      linear-gradient(90deg, transparent, var(--c)),
      repeating-conic-gradient(#999 0 25%, #ddd 0 50%) 0 0 / 8px 8px;
    border: 1px solid var(--border);
  }
  .al::-webkit-slider-thumb {
    appearance: none;
    width: 0.4rem;
    height: 1.1rem;
    border-radius: 0.2rem;
    background: #fff;
    border: 1px solid #000;
  }
  .al::-moz-range-thumb {
    width: 0.4rem;
    height: 1.1rem;
    border-radius: 0.2rem;
    background: #fff;
    border: 1px solid #000;
  }
  .nn {
    height: var(--d-ctl);
    min-width: var(--d-ctl);
    padding: 0;
    border: 1px solid var(--border);
    border-radius: 0.3077rem;
    background: var(--panel-2);
    color: var(--text);
  }
  .nn.on {
    background: var(--sel);
    border-color: var(--sel);
    color: #fff;
  }
</style>
