/**
 * The scenes the workshop can build, by the kind of what is to be seen.
 *
 * @module widgets/families/house/shared/rendering/workshop/scenes
 */
import type { BuiltScene } from '../../renderable';
import { frontDoorScene } from './frontDoor';
import { gardenScene } from './garden';
import { houseScene } from './house';
import { roomOutdoorsScene } from './roomOutdoors';
import { roomWindowScene } from './roomWindow';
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
        case 'roomWindow':
            return roomWindowScene(scene);
        case 'roomOutdoors':
            return roomOutdoorsScene(scene);
        case 'frontDoor':
            return frontDoorScene(scene);
        case 'garden':
            return gardenScene(scene);
    }
}
