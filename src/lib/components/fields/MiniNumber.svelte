<!--
  Campo numérico compacto en línea: un icono o letra a la izquierda (el nombre va en el tooltip) y el valor.
-->
<script lang="ts">
  import Icon from '../ui/Icon.svelte';

  interface Props {
    title: string;
    icon?: string;
    /** Letra en lugar de icono (X, Y, W, H…). */
    glyph?: string;
    value: number;
    step?: number;
    min?: number;
    max?: number;
    digits?: number;
    /** Ancho del campo (rem). */
    width?: number;
    onchange: (v: number) => void;
  }
  let { title, icon, glyph, value, step = 1, min, max, digits = 1, width = 3.6, onchange }: Props = $props();
  const shown = $derived(Math.round(value * 10 ** digits) / 10 ** digits);
</script>

<label class="mn" {title}>
  <span class="lead">{#if icon}<Icon name={icon} size={14} />{:else}{glyph}{/if}</span>
  <input
    type="number"
    aria-label={title}
    value={shown}
    {step}
    {min}
    {max}
    style:width="{width}rem"
    oninput={(e) => {
      const v = e.currentTarget.valueAsNumber;
      if (Number.isFinite(v)) onchange(v);
    }}
  />
</label>

<style>
  .mn {
    display: inline-flex;
    align-items: center;
    gap: 0.2rem;
    flex: none;
    color: var(--muted);
    font-size: 0.8462rem;
    font-weight: 700;
  }
  .lead {
    display: inline-grid;
    place-items: center;
    min-width: 0.9rem;
  }
  input {
    height: var(--d-ctl);
    padding: 0 0.25rem;
    box-sizing: border-box;
    color: var(--text);
    font-size: 0.9231rem;
    font-weight: 400;
    appearance: textfield;
    -moz-appearance: textfield;
  }
  input::-webkit-outer-spin-button,
  input::-webkit-inner-spin-button {
    appearance: none;
    margin: 0;
  }
</style>
