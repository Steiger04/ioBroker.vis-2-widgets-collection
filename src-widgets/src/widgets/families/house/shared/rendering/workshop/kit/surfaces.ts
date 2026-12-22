/**
 * What things are made of: how a surface takes the light.
 *
 * @module widgets/families/house/shared/rendering/workshop/kit/surfaces
 * @remarks
 * The colours stand at the corners of what is built, so few surfaces serve a whole scene. The grain of plaster and wood is
 * reckoned from where a point stands; there is no picture to load for it.
 */
import { makeLampUniforms, setLamps, takeLamps, type Lamp } from '../look/lampLight';
import { DoubleSide, MeshBasicMaterial, MeshStandardMaterial, ShadowMaterial, type Material } from 'three';

/** A pattern of heights over the scene, in the shader's words, by the point `at`; its slope tilts the surface. */
const GRAIN = {
    // Two sizes of grain, as a trowel leaves them.
    plaster: 'speckle(at * 0.55) * 0.5 + speckle(at * 0.16) * 0.9',
    // Long along the board.
    wood: 'speckle(at * vec3(0.9, 0.045, 0.9)) * 0.9 + speckle(at * vec3(2.2, 0.09, 2.2)) * 0.4',
    // The same along a board that lies.
    boards: 'speckle(at * vec3(0.03, 0.7, 0.7)) * 0.9 + speckle(at * vec3(0.07, 1.8, 1.8)) * 0.4',
    // Swathes, too large for a blade.
    lawn: 'speckle(at * 0.021) * 1.2 + speckle(at * 0.3) * 0.4',
    // Drifts, and crystals here and there.
    snow: 'speckle(at * 0.035) * 0.8 + speckle(at * 0.9) * 0.6',
} as const;

const SPECKLE = `
varying vec3 vStands;
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float speckle(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
        mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}`;

type Program = Parameters<Material['onBeforeCompile']>[0];

/** A surface with a grain: a shade of its colour, and what light there is falls on it unevenly. */
function grained(grain: keyof typeof GRAIN, depth: number, roughness: number): Material {
    const material = new MeshStandardMaterial({ vertexColors: true, roughness });
    material.onBeforeCompile = (shader: Program) => {
        shader.vertexShader = `varying vec3 vStands;\n${shader.vertexShader}`.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\nvStands = (modelMatrix * vec4(position, 1.0)).xyz;',
        );
        shader.fragmentShader = `${SPECKLE}\n${shader.fragmentShader}`.replace(
            '#include <color_fragment>',
            `#include <color_fragment>
            { vec3 at = vStands; diffuseColor.rgb *= 1.0 + (${GRAIN[grain]} - 0.7) * ${depth.toFixed(3)}; }`,
        );
    };
    material.customProgramCacheKey = () => `${grain} ${depth}`;
    return material;
}

const MAKERS = {
    matte: () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }),
    plaster: () => grained('plaster', 0.07, 0.92),
    wood: () => grained('wood', 0.3, 0.72),
    boards: () => grained('boards', 0.1, 0.62),
    lawn: () => grained('lawn', 0.22, 0.95),
    snow: () => grained('snow', 0.06, 0.8),
    tile: () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.58 }),
    satin: () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.38 }),
    metal: () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.5 }),
    leaf: () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: DoubleSide }),
    blade: () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
    /** Seen in the colour it is given: what shines, and rooms, whose light is reckoned as they are built. */
    shining: () => new MeshBasicMaterial({ vertexColors: true }),
    /** The same, and what is behind it shows through. */
    pane: () => new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
    /** Nothing but the shadow that falls on it: the ground of what is made without one (`Apart`). */
    shade: () => new ShadowMaterial({ opacity: 0.5 }),
} as const satisfies Readonly<Record<string, () => Material>>;

/** What a thing is made of. */
export type Surface = keyof typeof MAKERS;

const UNSHADED: ReadonlySet<Surface> = new Set(['shining', 'pane']);

/**
 * Whether a surface throws a shadow and takes one.
 *
 * @param surface - The surface.
 * @returns Whether it does.
 */
export const isShaded = (surface: Surface): boolean => !UNSHADED.has(surface);

/** The surfaces of a workshop: each is made when it is first needed and then serves everything. */
export class Surfaces {
    readonly #made = new Map<Surface, Material>();

    readonly #lamps = makeLampUniforms();

    /**
     * A surface.
     *
     * @param surface - Which one.
     * @returns Its material.
     */
    of(surface: Surface): Material {
        let material = this.#made.get(surface);
        if (!material) {
            material = MAKERS[surface]();
            if (isShaded(surface)) {
                this.#lightWithLamps(material);
            }
            this.#made.set(surface, material);
        }
        return material;
    }

    /**
     * Lets the lamps of a scene shine on them.
     *
     * @param lamps - The lamps that are on.
     * @param power - How bright they are.
     * @param scale - How many units of the scene are one of the lamps.
     */
    lampsOn(lamps: readonly Lamp[], power: number, scale = 1): void {
        setLamps(this.#lamps, lamps, power, scale);
    }

    /** Gives back what they hold of the graphics chip. They stay as they are and can be used again. */
    dispose(): void {
        this.#made.forEach(material => material.dispose());
    }

    #lightWithLamps(material: Material): void {
        const { onBeforeCompile } = material;
        material.onBeforeCompile = (shader, renderer) => {
            onBeforeCompile.call(material, shader, renderer);
            takeLamps(shader, this.#lamps);
        };
    }
}
