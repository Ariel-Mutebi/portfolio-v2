import {
  Box3,
  Scene,
  WebGLRenderer,
  type Object3D,
} from 'three';
import { createCameraRig } from './camera.ts';
import { createAirflow, loadAirflowPaths } from './airflow.ts';
import { createStudioEnvironment } from './environment.ts';
import { disposeModel, loadCarModel } from './model.ts';
import { createRenderer } from './renderer.ts';
import { createTunnel } from './tunnel.ts';

export type SceneStatus = 'loading' | 'ready' | 'error';

interface WindTunnelOptions {
  modelUrl: string;
  airflowUrl: string;
  onStatusChange?: (status: SceneStatus) => void;
}

/** Mounts the scene in a container and returns its cleanup function */
export function mountWindTunnel(
  container: HTMLElement,
  { modelUrl, airflowUrl, onStatusChange }: WindTunnelOptions,
) {
  onStatusChange?.('loading');

  let renderer: WebGLRenderer;

  try {
    renderer = createRenderer(container);
  } catch (error) {
    console.error('WebGL is unavailable', error);
    onStatusChange?.('error');
    return () => { };
  }

  let disposed = false;
  let visible = true;
  let frame = 0;
  let previousTime: number | undefined;
  let model: Object3D | undefined;
  let tunnel: ReturnType<typeof createTunnel> | undefined;
  let airflow: ReturnType<typeof createAirflow> | undefined;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scene = new Scene();
  const environment = createStudioEnvironment(renderer);
  scene.environment = environment.texture;

  /** Schedules at most one draw per screen frame */
  function render() {
    if (frame || !visible) return;
    frame = requestAnimationFrame(draw);
  }

  function draw(time: number) {
    frame = 0;
    const animating = model !== undefined && !reducedMotion.matches;
    if (reducedMotion.matches) airflow?.completeSweep();

    if (animating && previousTime !== undefined) {
      const delta = Math.min((time - previousTime) / 1000, 0.1);
      airflow?.update(delta);
      cameraRig.update(delta);
    }
    previousTime = animating ? time : undefined;

    renderer.render(scene, cameraRig.camera);

    /** Keeps the loop going only while the air is moving */
    if (animating) render();
  }

  /** Changes the drawing resolution, then redraws */
  function setResolution(maxRatio: number) {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxRatio));
    render();
  }

  const cameraRig = createCameraRig(renderer.domElement, {
    onChange: render,
    onDragStart: () => setResolution(1),
    onDragEnd: () => setResolution(1.5),
  });

  const resizeObserver = new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;

    renderer.setSize(width, height);
    cameraRig.resize(width, height);
    airflow?.resize(width, height);
    render();
  });
  resizeObserver.observe(container);

  /** Pauses drawing while the viewer is off-screen */
  const visibilityObserver = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;

    if (visible) return render();

    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = undefined;
  });
  visibilityObserver.observe(container);

  reducedMotion.addEventListener('change', render);

  /** The car can still be shown if the airflow fails to load */
  const pathsRequest = loadAirflowPaths(airflowUrl).catch((error) => {
    console.error('Airflow failed to load', error);
    return undefined;
  });

  Promise.all([loadCarModel(modelUrl), pathsRequest])
    .then(([car, paths]) => {
      /** The visitor may have left while the files were loading */
      if (disposed) return disposeModel(car);

      model = car;
      const floorY = new Box3().setFromObject(car).min.y;
      tunnel = createTunnel(floorY);
      scene.add(car, tunnel.group);

      if (paths) {
        airflow = createAirflow(paths);
        airflow.resize(container.clientWidth, container.clientHeight);
        scene.add(airflow.mesh);
      }

      render();
      onStatusChange?.('ready');
    })
    .catch((error) => {
      console.error('Scene failed to load', error);
      if (!disposed) onStatusChange?.('error');
    });

  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    visibilityObserver.disconnect();
    reducedMotion.removeEventListener('change', render);
    cameraRig.dispose();
    if (model) disposeModel(model);
    tunnel?.dispose();
    airflow?.dispose();
    environment.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  };
}
