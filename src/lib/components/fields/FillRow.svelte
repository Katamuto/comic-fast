<!--
  Relleno compacto: color liso (muestra + transparencia) con un botón para pasar a degradado, que despliega su editor
  debajo. Hace lo mismo que FillField pero en una sola línea.
-->
<script lang="ts">
  import { t } from '../../i18n/index.svelte';
  import type { Fill } from '../../model/types';
  import { DEFAULT_GRADIENT, fillColor, isGradient } from '../../render/paint';
  import ColorChip from './ColorChip.svelte';
  import GradientEditor from './GradientEditor.svelte';
  import IconBtn from './IconBtn.svelte';
  import Ribbon from './Ribbon.svelte';

  interface Props {
    title: string;
    icon?: string;
    value: Fill;
    onchange: (v: Fill) => void;
    /** Sin puntos ni guías en el lienzo (para el relleno del texto). */
    plain?: boolean;
  }
  let { title, icon = 'bucket', value, onchange, plain = false }: Props = $props();

  const gradient = $derived(isGradient(value) ? value : null);
  const toggleTitle = $derived(`${t('layer.gradient')}`);

  function toggle() {
    if (gradient) onchange(fillColor(value));
    else onchange({ ...DEFAULT_GRADIENT, c1: fillColor(value) });
  }
</script>

<Ribbon>
  {#if !gradient && typeof value === 'string'}
    <ColorChip {title} {icon} {value} {onchange} />
  {:else}
    <span class="gl">{title}</span>
  {/if}
  <IconBtn icon="gradient" title={toggleTitle} active={gradient !== null} onclick={toggle} />
</Ribbon>
{#if gradient}
  <GradientEditor g={gradient} {onchange} {plain} />
{/if}

<style>
  .gl {
    font-size: 0.8462rem;
    font-weight: 700;
    color: var(--muted);
  }
</style>
