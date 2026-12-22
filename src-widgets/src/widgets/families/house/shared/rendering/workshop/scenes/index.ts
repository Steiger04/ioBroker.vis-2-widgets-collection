/**
 * The scenes the workshop can build, by the kind of what is to be seen.
 *
 * @module widgets/families/house/shared/rendering/workshop/scenes
 */
import type { BuiltScene } from '../../renderable';
import { houseScene } from './house';
import type { Scene } from './scene';

const SCENES: { readonly [Kind in BuiltScene['kind']]: (scene: Extract<BuiltScene, { kind: Kind }>) => Scene } = {
    house: houseScene,
};

/**
 * The scene of a picture.
 *
 * @param scene - What is to be seen.
 * @returns The scene.
 */
export const sceneOf = (scene: BuiltScene): Scene => SCENES[scene.kind](scene);
