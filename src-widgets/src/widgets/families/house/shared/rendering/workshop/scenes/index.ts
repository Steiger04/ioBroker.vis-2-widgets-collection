/**
 * The scenes the workshop can build, by the kind of what is to be seen.
 *
 * @module widgets/families/house/shared/rendering/workshop/scenes
 */
import type { BuiltScene } from '../../renderable';
import { frontDoorScene } from './frontDoor';
import { houseScene } from './house';
import type { Scene } from './scene';

/**
 * The scene of a picture.
 *
 * @param scene - What is to be seen.
 * @returns The scene.
 */
export function sceneOf(scene: BuiltScene): Scene {
    switch (scene.kind) {
        case 'house':
            return houseScene(scene);
        case 'frontDoor':
            return frontDoorScene(scene);
    }
}
