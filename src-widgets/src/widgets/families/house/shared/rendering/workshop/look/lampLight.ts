/**
 * The light of the lamps outside: what falls out of a lit window onto its reveal, its sill, the ground and the snow.
 *
 * @module widgets/families/house/shared/rendering/workshop/look/lampLight
 * @remarks
 * Reckoned for every point by the surfaces themselves and not by lamps of the scene: a dozen lamps would each get a few
 * passes only and leave grains. A window is two lights: a bright area that shines softly to all sides, and the lamp in
 * the room, whose light comes through the opening as a beam with soft edges and the shadows of the bars in it. Nothing
 * but the opening stops it.
 */
import { Vector2, Vector4 } from 'three';

import type { Opening } from '../kit/outlines';
import type { Three } from '../kit/Kit';
import { toneOf } from '../kit/tones';

/** A lamp behind an opening in the front of the house. */
export interface Lamp {
    readonly opening: Opening;
    /** The depth its light comes out at. */
    readonly depth: number;
    /** Where the lamp hangs, as far as its beam goes by it. */
    readonly from: Three;
    /** How many panes stand beside each other: the bars between them throw a shadow. */
    readonly panes: number;
}

/** The most lamps a scene has: one for each place. */
const MOST = 12;

/** The amber of the light. */
const COLOR = toneOf('#ffb851');

/** The values the surfaces read; the same for all of them. */
export interface LampUniforms {
    readonly lampCount: { value: number };
    readonly lampPower: { value: number };
    readonly lampOpening: { readonly value: readonly Vector4[] };
    /** Where the lamp is, and the depth of the opening. */
    readonly lampFrom: { readonly value: readonly Vector4[] };
    readonly lampPanes: { readonly value: readonly Vector2[] };
}

/**
 * The values of no lamp.
 *
 * @returns Them.
 */
export const makeLampUniforms = (): LampUniforms => ({
    lampCount: { value: 0 },
    lampPower: { value: 0 },
    lampOpening: { value: Array.from({ length: MOST }, () => new Vector4()) },
    lampFrom: { value: Array.from({ length: MOST }, () => new Vector4()) },
    lampPanes: { value: Array.from({ length: MOST }, () => new Vector2()) },
});

/**
 * Lights the lamps of a scene.
 *
 * @param uniforms - The values the surfaces read.
 * @param lamps - The lamps that are on.
 * @param power - How bright they are against the light outside.
 */
export function setLamps(uniforms: LampUniforms, lamps: readonly Lamp[], power: number): void {
    uniforms.lampCount.value = Math.min(MOST, lamps.length);
    uniforms.lampPower.value = power;
    lamps.slice(0, MOST).forEach(({ opening: { left, right, bottom, top }, depth, from, panes }, index) => {
        uniforms.lampOpening.value[index].set(left, right, bottom, top);
        uniforms.lampFrom.value[index].set(...from, depth);
        uniforms.lampPanes.value[index].set(panes, (right - left) / panes);
    });
}

const LAMP_LIGHT = `
uniform int lampCount; uniform float lampPower;
uniform vec4 lampOpening[${MOST}]; uniform vec4 lampFrom[${MOST}]; uniform vec2 lampPanes[${MOST}];
vec3 lampLight(vec3 at, vec3 facing) {
    float sum = 0.0;
    for (int i = 0; i < ${MOST}; i++) {
        if (i >= lampCount) break;
        vec4 opening = lampOpening[i], lamp = lampFrom[i];
        float before = at.z - lamp.w;
        if (before <= 0.0) continue;
        // The bright area: from the point of it that stands for the whole, the nearer the closer it is.
        vec2 size = vec2(opening.y - opening.x, opening.w - opening.z);
        vec2 middle = vec2(opening.x + opening.y, opening.z + opening.w) * 0.5;
        vec2 nearest = clamp(at.xy, vec2(opening.x, opening.z), vec2(opening.y, opening.w));
        vec3 way = vec3(mix(nearest, middle, 0.45) - at.xy, -before);
        float far = length(way);
        float area = size.x * size.y;
        // What lies almost in its plane is behind the frame of the window.
        sum += area * (before / far) * smoothstep(0.02, 0.22, before / far) * max(dot(facing, way) / far, 0.0) / (3.1416 * far * far + area) * 0.85;
        // The beam: where the way to the lamp goes through the opening. The further off, the softer its edge.
        way = lamp.xyz - at;
        far = length(way);
        vec2 through = at.xy + way.xy * (before / (at.z - lamp.z));
        float soft = 1.2 + 11.0 * before / (at.z - lamp.z);
        vec2 inside = smoothstep(-soft, soft, size * 0.5 - abs(through - middle));
        float bar = abs(fract((through.x - opening.x) / lampPanes[i].y + 0.5) - 0.5) * lampPanes[i].y;
        float shadow = lampPanes[i].x > 1.0 ? 1.0 - 2.4 / soft * exp(-bar * bar / (soft * soft)) : 1.0;
        sum += inside.x * inside.y * clamp(shadow, 0.0, 1.0) * max(dot(facing, way) / far, 0.0)
            / (0.6 + far * far / 26000.0) * smoothstep(0.0, 30.0, before) * 0.9;
    }
    return vec3(${COLOR.map(part => part?.toFixed(4)).join(', ')}) * sum * lampPower;
}`;

/**
 * Lets a surface take the light of the lamps.
 *
 * @param shader - The program of the surface, before it is translated.
 * @param shader.uniforms - Its values.
 * @param shader.fragmentShader - What it does for every point.
 * @param uniforms - The lamps.
 */
export function takeLamps(shader: { uniforms: object; fragmentShader: string }, uniforms: LampUniforms): void {
    Object.assign(shader.uniforms, uniforms);
    // The eye looks straight ahead: which way is which for it is so in the scene as well.
    shader.fragmentShader = `${LAMP_LIGHT}\n${shader.fragmentShader}`.replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        reflectedLight.directDiffuse += lampLight(cameraPosition - vViewPosition, normal) * BRDF_Lambert(material.diffuseColor);`,
    );
}
