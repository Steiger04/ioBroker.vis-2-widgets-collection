/**
 * The lamps of a place outside: a string of lights, and the lights along a path.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/outdoorLights
 * @remarks
 * Each bulb is seen for itself, and shines for itself on what is near it (`Bulb`): that is most of what a terrace is in
 * the evening. Off they are of pale glass.
 */
import type { Foot } from '../../outdoorsInSpace';
import { AMBER, putGlow } from '../kit/glow';
import type { Kit, Three } from '../kit/Kit';
import { blanket, SNOW } from '../kit/snow';
import { mixed, times, toneOf } from '../kit/tones';
import { onWay, putLine } from '../kit/ways';
import type { Bulb } from '../look/lampLight';
import { partOf } from '../scenes/scene';

/** A swag of a string of lights: the two hooks it hangs on. */
export type Swag = readonly [from: Three, to: Three];

/** How far a swag hangs down, how far apart its bulbs are and how large each is. */
const STRING = { sag: 15, apart: 14, bulb: 2.9, drop: 4 } as const;

/** The colours of what burns: its heart, and its edge. */
const HEART = times(toneOf('#ffe9bd'), 2.6);
const EDGE = times(toneOf('#ff9d38'), 1.15);

/** The glass of a lamp that is off. */
const DARK_GLASS = '#dfe6ee';

const hanging = ([from, to]: Swag, share: number, size: number): Three => {
    const [x, y, z] = onWay(from, to, share);
    return [x, y - 4 * STRING.sag * size * share * (1 - share), z];
};

/** Where the bulbs of a swag hang. */
function bulbsOf(swag: Swag, size: number): Three[] {
    const [from, to] = swag;
    const count = Math.max(2, Math.round(Math.hypot(to[0] - from[0], to[2] - from[2]) / (STRING.apart * size)));
    return Array.from({ length: count }, (_, index) => {
        const [x, y, z] = hanging(swag, (index + 0.5) / count, size);
        return [x, y - STRING.drop * size, z];
    });
}

/** Puts what burns, or does not: a round glass. */
function putGlass(kit: Kit, at: Three, radius: number, lit: boolean, stretch: Three = [1, 1, 1]): void {
    kit.ball(radius, at, lit ? (_, { z }) => mixed(EDGE, HEART, Math.max(0, z) ** 1.5) : DARK_GLASS, {
        of: lit ? 'shining' : 'satin',
        sides: 12,
        stretch,
    });
}

/** A string of lights: its swags, whether it is on, and how large it is built. */
export const garlandPart = partOf(
    'garland',
    function* putGarland(kit: Kit, swags: readonly Swag[], lit: boolean, size: number) {
        for (const swag of swags) {
            const cord = Array.from({ length: 15 }, (_, index) => hanging(swag, index / 14, size));
            putLine(kit, cord, 0.7 * size, '#27303f', { sides: 5 });
            for (const [x, y, z] of bulbsOf(swag, size)) {
                kit.rod([1.5 * size, 1.7 * size], 3.4 * size, [x, y + 3.4 * size, z], '#27303f', { sides: 8 });
                putGlass(kit, [x, y, z], STRING.bulb * size, lit, [1, 1.15, 1]);
                if (lit) {
                    putGlow(kit, [x, y, z], 13 * size, AMBER, 0.62);
                }
            }
            yield;
        }
    },
);

/**
 * The light of a string.
 *
 * @param swags - Its swags.
 * @param size - How large it is built.
 * @returns It.
 */
export const garlandLight = (swags: readonly Swag[], size = 1): readonly Bulb[] =>
    swags.flatMap(swag => bulbsOf(swag, size)).map(at => ({ at, power: 0.62, size }));

/** A light of a path: how high its glass is, and how large. */
const PATH_LIGHT = { post: 25, glass: 12, wide: 6.4, cap: 11 } as const;

/** Lights along a path, so many times as large: a lantern on a post, its cap over it. */
export const pathLightsPart = partOf(
    'pathLights',
    function* putPathLights(kit: Kit, feet: readonly Foot[], lit: boolean, snow: boolean, size: number) {
        const { post, glass, wide, cap } = PATH_LIGHT;
        const metal = '#2b3547';
        for (const [atX, atZ] of feet) {
            kit.moved(
                [atX, 0, atZ],
                [0, 0, 0],
                () => {
                    const foot = snow ? 7 / size : 0;
                    kit.rod([5, 6], 2.4, [0, foot + 1, 0], metal, { of: 'satin', sides: 18 });
                    kit.rod([1.9, 2.2], post, [0, foot + post / 2, 0], metal, { of: 'satin', sides: 10 });
                    kit.rod([wide + 1, 4], 2.4, [0, foot + post, 0], metal, { of: 'satin', sides: 18 });
                    const middle = foot + post + 1 + glass / 2;
                    kit.rod(
                        [wide, wide],
                        glass,
                        [0, middle, 0],
                        lit
                            ? ({ y }, { z: facing }) => {
                                  const heart = Math.max(0, facing) * (1 - Math.abs(y - middle) / glass);
                                  return mixed(EDGE, HEART, heart);
                              }
                            : times(toneOf('#a9b6c4'), 1),
                        { of: lit ? 'shining' : 'satin', sides: 20 },
                    );
                    // Bars before the glass, so it is a lantern and no candle.
                    for (let bar = 0; bar < 4; bar++) {
                        const way = Math.PI / 4 + (bar * Math.PI) / 2;
                        kit.rod([0.7, 0.7], glass, [Math.cos(way) * wide, middle, Math.sin(way) * wide], metal, {
                            of: 'satin',
                            sides: 6,
                        });
                    }
                    const top = foot + post + 1 + glass;
                    kit.rod([3, cap], 6, [0, top + 3, 0], metal, { of: 'satin', sides: 20 });
                    kit.ball(1.8, [0, top + 7, 0], metal, { of: 'satin', sides: 10 });
                    if (snow) {
                        kit.put(blanket([cap * 1.8, cap * 1.8, 7], 1, atX), [0, top + 2.6, 0], SNOW, { of: 'snow' });
                    }
                    if (lit) {
                        putGlow(kit, [0, middle, 0], 40, AMBER, 0.5);
                    }
                },
                size,
            );
            yield;
        }
    },
);

/**
 * The light of the lights along a path. Their caps let none of it upwards.
 *
 * @param feet - Where they stand.
 * @param size - How large they are built.
 * @returns It.
 */
export const pathLight = (feet: readonly Foot[], size = 1): readonly Bulb[] =>
    feet.map(([x, z]) => {
        const high = (PATH_LIGHT.post + PATH_LIGHT.glass / 2) * size;
        return { at: [x, high, z], power: 3.2, below: high + 8 * size, size };
    });
