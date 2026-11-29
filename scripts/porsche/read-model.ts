import { NodeIO, type mat4, type Node, type vec3 } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';

export interface Part {
  materialName: string;
  localPoints: vec3[];
  matrix: mat4;
  indices: number[];
}

const flattenNodes = (node: Node): Node[] => [node, ...node.listChildren().flatMap(flattenNodes)];

const toParts = (node: Node): Part[] =>
  (node.getMesh()?.listPrimitives() ?? []).map((primitive) => {
    const positions = primitive.getAttribute('POSITION');
    if (!positions) throw new Error('A mesh has no positions');

    const indices = primitive.getIndices()?.getArray();

    return {
      materialName: primitive.getMaterial()?.getName() ?? '',
      localPoints: Array.from(
        { length: positions.getCount() },
        (_, i) => positions.getElement(i, [0, 0, 0]) as vec3,
      ),
      /** Without indices, every three vertices make a triangle */
      indices: indices
        ? Array.from(indices)
        : Array.from({ length: positions.getCount() }, (_, i) => i),
      matrix: node.getWorldMatrix(),
    };
  });

export async function readModel(path: string) {
  await MeshoptDecoder.ready;

  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const root = (await io.read(path)).getRoot();
  const scene = root.getDefaultScene() ?? root.listScenes()[0];
  if (!scene) throw new Error('The model has no scene');

  return scene.listChildren().flatMap(flattenNodes).flatMap(toParts);
}
