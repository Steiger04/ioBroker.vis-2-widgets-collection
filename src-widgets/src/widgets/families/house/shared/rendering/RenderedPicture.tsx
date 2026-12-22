/**
 * A gerechnetes Bild over the gezeichnetes one (ADR-0148): asks the Studio for it and blends it in once it is there.
 *
 * @module widgets/families/house/shared/rendering/RenderedPicture
 * @remarks
 * Fills the positioned element around it, over the drawn picture, which stays where it is: until the first picture is
 * finished, and wherever there is none, it is what is seen. A picture stays until the next one covers it.
 *
 * It asks anew only when what is to be seen changes and has stopped changing for a moment, so „Alles aus“ makes one picture
 * and not one for each lamp; and when the size changes, once that has settled. No box is too small for it: a page with
 * widgets of several sizes would show two kinds of pictures else. Where it can not be seen it asks for nothing, and keeps
 * the picture it has for when it can.
 *
 * Where the house says that its pictures stay drawn (`useRendersPictures`), it is as if there were none to render.
 *
 * A picture that shows something else than what is does not stay for longer than a second: when the next one is not there
 * by then, the drawn one comes back until it is.
 */
import { Box } from '@mui/material';
import {
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    useSyncExternalStore,
    type CSSProperties,
    type ReactElement,
    type ReactNode,
} from 'react';

import useElementDimensions from '@/core/util/useElementDimensions';
import { useReducedMotion } from '@/widgets/families/shared/motion';
import { isTooSmallFor } from '../drawing/houseAlone';
import type { Rect } from '../drawing/places';
import { useRendersPictures } from '../House';
import { lyingIn } from './lyingIn';
import { cutoutOf, type BoxSize, type View } from './pictureSpace';
import type { BuiltScene } from './renderable';
import { LATE_AFTER, PAUSE } from './studio/effort';
import type { PictureOrder } from './studio/pictureOrder';
import { StudioContext } from './studio/StudioContext';
import useIsSeen from './useIsSeen';

/** How long a picture takes to blend in (ms), as everything in the drawing does. */
export const BLENDING = 600;

/** When a picture that is not true any more gives way to the drawn one, and how long that takes (ms): a second in all. */
const LATE = { after: LATE_AFTER, blending: 200 } as const;

/** How long a size has to stay before a picture is made for it (ms). */
const SETTLING = 200;

/** The most pixels a picture is made with: so many for a unit of the page, and so many in all. */
const MOST_PIXELS = { ratio: 2, all: 4_000_000 } as const;

/** The size of a picture for a box in pixels of the device: sharp, but no larger than can be seen or paid for. */
function pixelsFor({ width, height }: BoxSize, ratio: number): BoxSize {
    const scale = Math.min(ratio, MOST_PIXELS.ratio, Math.sqrt(MOST_PIXELS.all / (width * height)));
    return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/**
 * What is to be seen, as text, once it has stopped changing. The first one is there at once, and so is that there is
 * none: the picture must not show then what is no longer so.
 */
function usePaused(text: string | undefined): string | undefined {
    const [paused, setPaused] = useState(text);
    if (paused !== text && (!paused || !text)) {
        setPaused(text);
    }
    useEffect(() => {
        const timer = setTimeout(() => setPaused(text), PAUSE);
        return () => clearTimeout(timer);
    }, [text]);
    return text && paused;
}

/**
 * The size of an element, and the one that has settled; the first one has at once. In a view that is not open an element
 * has none: then it is the last one.
 */
function useSettledSize(element: HTMLElement | null): { readonly now?: BoxSize; readonly settled?: BoxSize } {
    const { width, height } = useElementDimensions(element);
    const [settled, setSettled] = useState<BoxSize>();
    if (!settled && width && height) {
        setSettled({ width, height });
    }
    useEffect(() => {
        if (!width || !height) {
            return undefined;
        }
        const timer = setTimeout(
            () => setSettled(last => (last?.width === width && last.height === height ? last : { width, height })),
            SETTLING,
        );
        return () => clearTimeout(timer);
    }, [width, height]);
    return { now: width && height ? { width, height } : settled, settled };
}

/** Blends in or out, in so many ms; at once in none. */
const fading = (visible: boolean, time: number): CSSProperties => ({
    opacity: visible ? 1 : 0,
    transition: time ? `opacity ${time / 1000}s ease` : 'none',
});

/** A finished picture as it lies over the others. */
interface Layer<Scene> {
    /** One picture can lie there twice: a lamp turned on and off again. */
    readonly id: number;
    /** Its order, as text. */
    readonly order: string;
    readonly image: Blob;
    readonly apart?: Blob;
    readonly scene: Scene;
    readonly cutout: Rect;
    /** Whether it can be seen: the browser has it at hand. */
    readonly loaded: boolean;
}

/** Props of {@link LayerImage}. */
interface LayerImageProps {
    readonly image: Blob;
    readonly style: CSSProperties;
    readonly onLoad: () => void;
    readonly onError: () => void;
}

/** The picture itself. Its address in the page is given back with it. */
function LayerImage({ image, style, onLoad, onError }: LayerImageProps): ReactElement {
    const element = useRef<HTMLImageElement>(null);
    useEffect(() => {
        const address = URL.createObjectURL(image);
        element.current?.setAttribute('src', address);
        return () => URL.revokeObjectURL(address);
    }, [image]);
    return (
        <img
            ref={element}
            alt=""
            draggable={false}
            onLoad={onLoad}
            onError={onError}
            style={style}
        />
    );
}

/** Props of {@link LayerOver}. */
interface LayerOverProps {
    readonly id: number;
    readonly loaded: boolean;
    /** How long it takes to blend in (ms). */
    readonly blending: number;
    /** Told once it has blended in, so nothing below it is seen any more. */
    readonly onCovers: (id: number) => void;
    readonly children: ReactNode;
}

/** A finished picture, with what goes with it, over those before it. */
function LayerOver({ id, loaded, blending, onCovers, children }: LayerOverProps): ReactElement {
    // Each has a time of its own: where pictures come faster than they blend in those below still go one by one.
    useEffect(() => {
        if (!loaded) {
            return undefined;
        }
        const timer = setTimeout(() => onCovers(id), blending);
        return () => clearTimeout(timer);
    }, [id, loaded, blending, onCovers]);
    return <div style={{ position: 'absolute', inset: 0, ...fading(loaded, blending) }}>{children}</div>;
}

/** What lies over a finished picture and goes with it. */
export interface PictureBelow<Scene> {
    /** What the picture shows. */
    readonly scene: Scene;
    /** The part of the plane it shows. */
    readonly cutout: Rect;
    /** What of it moves, as a picture of its own (`FinishedPicture`). */
    readonly apart?: Blob;
}

/** Props of {@link RenderedPicture}. */
export interface RenderedPictureProps<Scene extends BuiltScene> {
    /** What is to be seen; none where the picture stays drawn. */
    readonly scene: Scene | undefined;
    /** The part of the picture that is always seen. */
    readonly view: View;
    /**
     * What a box shows instead that is too small for that view, or no wider than so many pixels; none where every box
     * shows the same.
     */
    readonly small?: { readonly scene: Scene | undefined; readonly view: View; readonly upTo?: number };
    /** What moves over the picture. */
    readonly over?: (below: PictureBelow<Scene>) => ReactNode;
    /** What is known already and not yet in the picture that is seen: drawn over it until the next one is there. */
    readonly ahead?: (shown: Scene) => ReactNode;
    /** Whether a picture shows all there is with what is drawn over it: then each change of that gives it another second. */
    readonly isTrueWithAhead?: (shown: Scene) => boolean;
    /** Told what the picture that is seen shows; nothing while that is the drawn one. */
    readonly onShown: (shown: Scene | undefined) => void;
}

/**
 * The picture.
 *
 * @param props - Component props, see {@link RenderedPictureProps}.
 * @param props.scene - What is to be seen.
 * @param props.view - The part that is always seen.
 * @param props.small - What a small box shows instead.
 * @param props.over - What moves over the picture.
 * @param props.ahead - What is drawn over a picture that is not up to date.
 * @param props.isTrueWithAhead - Whether that is all it lacks.
 * @param props.onShown - Told what is seen.
 * @returns The picture; empty where there is none.
 */
export default function RenderedPicture<Scene extends BuiltScene>({
    scene: whole,
    view: wide,
    small,
    over,
    ahead,
    isTrueWithAhead,
    onShown,
}: RenderedPictureProps<Scene>): ReactElement {
    const studio = useContext(StudioContext);
    const blending = useReducedMotion() ? 0 : BLENDING;
    const [element, setElement] = useState<HTMLElement | null>(null);
    const { now, settled: size } = useSettledSize(element);
    const isSeen = useIsSeen(element);
    const isSmall = !!size && (small?.upTo === undefined ? isTooSmallFor(wide, size) : size.width <= small.upTo);
    const { scene, view } = small && isSmall ? small : { scene: whole, view: wide };
    const tries = useSyncExternalStore(studio.subscribe, studio.tries);

    // As text, so only what makes another picture makes another order.
    const isOn = useRendersPictures();
    const truth = useMemo(() => (isOn ? (JSON.stringify(scene) as string | undefined) : undefined), [isOn, scene]);
    const paused = usePaused(truth);
    const wanted = useMemo(() => {
        if (!paused || !size) {
            return undefined;
        }
        const cutout = cutoutOf(view, size);
        const pixels = pixelsFor(size, window.devicePixelRatio || 1);
        return JSON.stringify({ scene: JSON.parse(paused) as Scene, cutout, pixels });
    }, [paused, view, size]);

    const [layers, setLayers] = useState<readonly Layer<Scene>[]>([]);
    const seen = layers.filter(({ loaded }) => loaded).pop();
    const isBehind = !!seen && JSON.stringify(seen.scene) !== truth;
    // For whoever asks for a picture: it is no reason to ask.
    const isChange = useRef(false);
    useEffect(() => {
        isChange.current = isBehind;
    }, [isBehind]);

    /** The order the Studio has no picture for, and how many times it was told to try again before. */
    const [refused, setRefused] = useState<{ readonly order: string; readonly tries: number }>();
    const isRefused = !!wanted && refused?.order === wanted;
    const isMissing =
        !!wanted && layers[layers.length - 1]?.order !== wanted && !(isRefused && refused?.tries === tries);
    useEffect(() => {
        if (!wanted || !isMissing || !isSeen) {
            return undefined;
        }
        const given = new AbortController();
        const order = JSON.parse(wanted) as PictureOrder & { readonly scene: Scene };
        void studio.picture(order, given.signal, isChange.current).then(answer => {
            if (!answer || given.signal.aborted) {
                return;
            }
            if ('refused' in answer) {
                setRefused({ order: wanted, tries });
                return;
            }
            const { image, apart } = answer.picture;
            const { scene: shows, cutout } = order;
            setRefused(undefined);
            setLayers(before => {
                const { id = 0, order: last } = before[before.length - 1] ?? {};
                return last === wanted
                    ? before
                    : [...before, { id: id + 1, order: wanted, image, apart, scene: shows, cutout, loaded: false }];
            });
        });
        return () => given.abort();
    }, [studio, wanted, isMissing, isSeen, tries]);

    /** What the picture that is seen has to catch up with; the same for all that is not drawn over it either. */
    const behind = isBehind ? (isTrueWithAhead?.(seen.scene) && truth) || 'more' : undefined;
    /** The last picture that did not catch up in time: it and those below go before another one is seen. */
    const [late, setLate] = useState<number>();
    if (late !== undefined && late === seen?.id && !behind) {
        // It is true again.
        setLate(undefined);
    }
    // One that comes meanwhile and is not true either gets no time of its own.
    const seenNow = useRef(seen?.id);
    useEffect(() => {
        seenNow.current = seen?.id;
    }, [seen?.id]);
    useEffect(() => {
        if (!behind) {
            return undefined;
        }
        const timer = setTimeout(() => setLate(seenNow.current), LATE.after);
        return () => clearTimeout(timer);
    }, [behind]);
    const isLate = late !== undefined;
    /** With it goes one that has come since and is not true either. */
    const going = isLate && behind ? seen?.id : late;
    useEffect(() => {
        if (going === undefined) {
            return undefined;
        }
        const timer = setTimeout(() => {
            setLayers(before => before.filter(({ id }) => id > going));
            setLate(undefined);
        }, blending && LATE.blending);
        return () => clearTimeout(timer);
    }, [going, blending]);

    const isDrawn = !wanted || isRefused || isLate;
    const shown = isDrawn ? undefined : seen?.scene;
    useEffect(() => onShown(shown), [onShown, shown]);

    // What is covered goes once it is: what lies below a picture, and all of it by the drawn one.
    const onCovers = useCallback(
        (id: number) =>
            setLayers(before => (before.some(one => one.id < id) ? before.filter(one => one.id >= id) : before)),
        [],
    );
    const isCovered = isDrawn && !isLate && layers.length > 0;
    useEffect(() => {
        if (!isCovered) {
            return undefined;
        }
        const timer = setTimeout(() => setLayers([]), blending);
        return () => clearTimeout(timer);
    }, [isCovered, blending]);

    const box = now && cutoutOf(view, now);
    return (
        <Box
            ref={setElement}
            aria-hidden
            className="house-rendered"
            data-house-shown={shown ? '' : undefined}
            sx={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}
            style={fading(!isDrawn, blending && isLate ? LATE.blending : blending)}
        >
            {box
                ? layers.map(({ id, order, image, apart, scene: shows, cutout, loaded }) => {
                      const at = lyingIn(box, cutout);
                      return (
                          <LayerOver
                              key={id}
                              {...{ id, loaded, blending, onCovers }}
                          >
                              <LayerImage
                                  image={image}
                                  style={at}
                                  onLoad={() =>
                                      setLayers(before =>
                                          before.map(layer => (layer.id === id ? { ...layer, loaded: true } : layer)),
                                      )
                                  }
                                  onError={() => setRefused({ order, tries })}
                              />
                              {over ? <div style={at}>{over({ scene: shows, cutout, apart })}</div> : null}
                              {ahead ? (
                                  <svg
                                      viewBox={`${cutout.x} ${cutout.y} ${cutout.width} ${cutout.height}`}
                                      preserveAspectRatio="none"
                                      style={at}
                                  >
                                      {ahead(shows)}
                                  </svg>
                              ) : null}
                          </LayerOver>
                      );
                  })
                : null}
        </Box>
    );
}
