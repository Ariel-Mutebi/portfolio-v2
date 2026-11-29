<script lang="ts">
  import { mountWindTunnel, type SceneStatus } from './tunnel/index.ts';

  interface Props {
    modelUrl: string;
    airflowUrl: string;
  }

  let { modelUrl, airflowUrl }: Props = $props();
  let status = $state<SceneStatus>('loading');

  $effect(() => {
    if (status !== 'loading') {
      window.dispatchEvent(new Event('page-ready'));
    }
  });
</script>

<div class="relative h-dvh w-full">
  <div
    class="h-full w-full cursor-grab overflow-hidden bg-linear-to-b from-white via-ebony-50 via-55% to-white active:cursor-grabbing"
    role="img"
    aria-label="3D model of a Porsche 992 GT3 R race car"
    data-await-ready={status === 'loading' ? '' : undefined}
    {@attach (element) =>
      mountWindTunnel(element, {
        modelUrl,
        airflowUrl,
        onStatusChange: (next) => (status = next),
      })}
  ></div>
</div>
