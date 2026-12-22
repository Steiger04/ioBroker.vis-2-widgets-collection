/**
 * The sky of a scene, as the drawing has it (`Sky`): its colours, the sun where it stands, the moon among the stars, and
 * clouds.
 *
 * @module widgets/families/house/shared/rendering/workshop/sky
 */
import { Color, ShaderMaterial, Vector3 } from 'three';

import type { Light } from './look/light';

/** Where the sun and the moon stand from the left edge, in shares of the width and in heights of the picture. */
const FROM_LEFT = [0.07, 0.17] as const;

/** How far the moon is from the top, in shares. */
const MOON_FROM_TOP = 0.22;

const COVERS = { none: 0, some: 1, closed: 2 } as const;

/** The clouds of a sky that is not closed: where each stands, in shares of the width and of the height, and its size. */
const CLOUDS = [
    [0.05, 0.62, 0.085],
    [0.3, 0.9, 0.07],
    [0.66, 0.8, 0.07],
    [0.82, 0.86, 0.115],
] as const;

/**
 * The sky over a whole picture.
 *
 * @param vertexShader - Draws over all of it.
 * @returns Its material.
 */
export const makeSky = (vertexShader: string): ShaderMaterial =>
    new ShaderMaterial({
        vertexShader,
        depthTest: false,
        depthWrite: false,
        uniforms: {
            skyTop: { value: new Color() },
            skyMiddle: { value: new Color() },
            skyLow: { value: new Color() },
            cloud: { value: new Color() },
            cloudFar: { value: new Color() },
            sunColor: { value: new Color() },
            // Where it is, from the lower left corner, in heights of the picture; its size, 0 for none.
            sun: { value: new Vector3() },
            moon: { value: new Vector3() },
            aspect: { value: 1 },
            stars: { value: 0 },
            cover: { value: 0 },
        },
        fragmentShader: `
            uniform vec3 skyTop, skyMiddle, skyLow, cloud, cloudFar, sunColor, sun, moon;
            uniform float aspect, stars; uniform int cover; varying vec2 vAt;
            float hash(vec2 at) { at = fract(at * vec2(0.1031, 0.1137)); at += dot(at, at.yx + 33.33); return fract((at.x + at.y) * at.x * 7.13); }
            float noise(vec2 at) {
                vec2 i = floor(at), f = fract(at); f = f * f * (3.0 - 2.0 * f);
                return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
            }
            float billows(vec2 at) {
                float sum = 0.0, part = 0.5;
                for (int i = 0; i < 5; i++) { sum += noise(at) * part; at = at * 2.03 + 17.3; part *= 0.5; }
                return sum;
            }
            // How deep a point is in a cloud: heads over a flat foot.
            float heads(vec2 at, vec2 where, float size) {
                vec2 p = (at - where) / size;
                p += (billows(at * 13.0 + where * 40.0) - 0.48) * vec2(0.55, 0.45);
                float in1 = 0.62 - length((p - vec2(-0.95, 0.02)) * vec2(1.0, 1.1));
                float in2 = 0.92 - length(p - vec2(-0.25, 0.24));
                float in3 = 0.74 - length(p - vec2(0.6, 0.14));
                float in4 = 0.5 - length((p - vec2(1.25, -0.02)) * vec2(1.0, 1.1));
                float deep = max(max(in1, in2), max(in3, in4));
                return min(deep, (p.y + 0.36) * 1.3);
            }
            void main() {
                float up = vAt.y;
                vec3 sky = mix(skyLow, skyMiddle, smoothstep(0.16, 0.62, up));
                sky = mix(sky, skyTop, smoothstep(0.5, 1.08, up));
                vec2 at = vec2(vAt.x * aspect, up);
                float far = distance(at, sun.xy);
                if (sun.z > 0.0) {
                    sky += sunColor * (exp(-far * far * 46.0) * 0.32 + exp(-far * 5.0) * 0.14);
                    sky = mix(sky, sunColor * 2.6, smoothstep(sun.z, sun.z * 0.93, far));
                }
                float clear = 1.0;
                if (moon.z > 0.0) {
                    float out1 = distance(at, moon.xy) / moon.z;
                    sky += vec3(0.42, 0.6, 1.0) * (exp(-out1 * out1 * 0.12) * 0.1 + exp(-out1 * 0.42) * 0.12);
                    float disc = smoothstep(1.0, 0.95, out1);
                    // A crescent, the rest of it faint: an ornament that says nothing of its phase.
                    float shade = smoothstep(0.98, 1.1, distance(at, moon.xy + vec2(-0.46, 0.14) * moon.z) / moon.z);
                    sky = mix(sky, mix(sky * 1.12 + vec3(0.004, 0.008, 0.016), vec3(1.5, 1.6, 1.75), shade), disc);
                    clear -= disc;
                }
                if (stars > 0.0) {
                    vec2 grid = at * 34.0, cell = floor(grid);
                    float one = hash(cell + 3.7);
                    vec2 off = vec2(hash(cell + 11.1), hash(cell + 23.9)) - 0.5;
                    float size = 0.03 + 0.055 * hash(cell + 31.3);
                    float star = smoothstep(size, size * 0.35, length(fract(grid) - 0.5 - off * 0.8)) * step(0.72, one);
                    sky += vec3(0.86, 0.92, 1.0) * star * stars * clear * (0.35 + 0.9 * hash(cell + 7.7)) * smoothstep(0.34, 0.75, up);
                }
                if (cover == 1) {
                    ${CLOUDS.map(
                        ([x, y, size]) => `{
                        vec2 where = vec2(${x.toFixed(3)} * aspect, ${y.toFixed(3)});
                        const float size = ${size.toFixed(3)};
                        // None stands before the sun or the moon.
                        vec3 shining = sun.z > 0.0 ? sun : moon;
                        float beside = where.x - shining.x;
                        if (shining.z > 0.0 && abs(where.y - shining.y) < size + shining.z)
                            where.x = shining.x + (beside < 0.0 ? -1.0 : 1.0) * max(abs(beside), size * 1.95 + shining.z);
                        float deep = heads(at, where, size);
                        if (deep > 0.0) {
                            // Bright where it bulges towards the light, in the shade of itself at its foot.
                            float near = deep - heads(at + vec2(-0.09, 0.12) * size, where, size);
                            float wide = deep - heads(at + vec2(-0.3, 0.42) * size, where, size);
                            float light = clamp(0.4 + near * 1.6 + wide * 0.75 + (up - where.y) / size * 0.42, 0.0, 1.0);
                            vec3 shade = mix(cloudFar, sky, 0.38) * 0.93;
                            sky = mix(sky, mix(shade, cloud, light), smoothstep(0.0, 0.3, deep));
                        }
                    }`,
                    ).join('\n')}
                } else if (cover == 2) {
                    // One lid of long heaps, flatter towards the horizon.
                    vec2 lid = vec2(at.x, up * up * 1.1) * vec2(2.3, 5.4);
                    float deep = billows(lid + billows(lid * 1.7) * 0.9);
                    float lee = billows(lid + vec2(-0.16, 0.3) + billows(lid * 1.7) * 0.9);
                    float light = clamp(0.5 + (deep - lee) * 1.6 + (deep - 0.48) * 1.1, 0.0, 1.0);
                    sky = mix(sky, mix(cloudFar, cloud, light), smoothstep(0.12, 0.6, up) * 0.9);
                }
                gl_FragColor = vec4(sky, 1.0);
            }`,
    });

/**
 * Sets the sky as it is in a light.
 *
 * @param material - The sky.
 * @param material.uniforms - What it reads.
 * @param light - The light.
 * @param light.sky - The sky in it.
 * @param light.sun - The sun in it.
 * @param aspect - How many times as wide as high the picture is.
 */
export function setSky({ uniforms }: ShaderMaterial, { sky, sun }: Light, aspect: number): void {
    const { colors, sunFromTop, isNight, isMoonless, clouds } = sky;
    for (const [name, color] of Object.entries(colors)) {
        (uniforms[name].value as Color).set(color);
    }
    if (isNight) {
        // Not as black above as the drawing has it: the edges of the roof have to stand out against it.
        (uniforms.skyTop.value as Color).lerp(uniforms.skyMiddle.value as Color, 0.4);
    }
    (uniforms.sunColor.value as Color).set(sun.color);
    uniforms.aspect.value = aspect;
    const [share, more] = FROM_LEFT;
    const x = share * aspect + more;
    const isOpen = clouds !== 'closed';
    (uniforms.sun.value as Vector3).set(x, 1 - (sunFromTop ?? 0), sunFromTop === undefined ? 0 : 0.05);
    (uniforms.moon.value as Vector3).set(x, 1 - MOON_FROM_TOP, isNight && isOpen && !isMoonless ? 0.052 : 0);
    uniforms.stars.value = isNight && isOpen ? 1 : 0;
    uniforms.cover.value = COVERS[clouds];
}
