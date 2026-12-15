<!--
  Deslizador compacto en línea con icono (el nombre va en el tooltip) y el valor a la derecha.
-->
<script lang="ts">
  import Icon from '../ui/Icon.svelte';

  interface Props {
    title: string;
    icon?: string;
    glyph?: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    onchange: (v: number) => void;
  }
  let { title, icon, glyph, value, min, max, step = 0.01, onchange }: Props = $props();
</script>

<label class="mr" {title}>
  <span class="lead">{#if icon}<Icon name={icon} size={14} />{:else}{glyph}{/if}</span>
  <input type="range" aria-label={title} {min} {max} {step} {value} oninput={(e) => onchange(e.currentTarget.valueAsNumber)} />
  <em>{Math.round(value * 100) / 100}</em>
</label>

<style>
  .mr {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    flex: 1 1 7rem;
    min-width: 6rem;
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
    flex: 1;
    min-width: 2.5rem;
    height: var(--d-ctl);
    margin: 0;
  }
  em {
    flex: none;
    min-width: 2rem;
    text-align: right;
    font-style: normal;
    font-weight: 400;
    color: var(--text);
  }
</style>
