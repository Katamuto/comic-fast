<!--
  Modo de fusión (cómo se mezcla con lo de debajo), compacto: icono + selector.
-->
<script lang="ts">
  import { t } from '../../i18n/index.svelte';
  import type { BlendMode } from '../../model/types';
  import { BLEND_MODES, isBlendMode } from '../../render/blend';
  import MiniSelect from './MiniSelect.svelte';

  interface Props {
    value: BlendMode | undefined;
    onchange: (v: BlendMode) => void;
  }
  let { value, onchange }: Props = $props();

  const current = $derived(isBlendMode(value) ? value : 'normal');
</script>

<MiniSelect title={t('insp.blend')} icon="blend" value={current} onchange={(v) => onchange(v as BlendMode)}>
  {#each BLEND_MODES as m (m)}
    <option value={m}>{t(`blend.${m}`)}</option>
  {/each}
</MiniSelect>
