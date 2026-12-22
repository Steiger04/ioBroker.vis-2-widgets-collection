/**
 * A picture of the Studio on the page.
 *
 * @module widgets/families/house/shared/rendering/BlobImage
 */
import { useEffect, useRef, type CSSProperties, type ReactElement } from 'react';

/** Props of {@link BlobImage}. */
export interface BlobImageProps {
    readonly image: Blob;
    readonly style: CSSProperties;
    /** Told once it can be seen. */
    readonly onLoad?: () => void;
    readonly onError?: () => void;
}

/**
 * The picture. Its address in the page is given back with it.
 *
 * @param props - Component props, see {@link BlobImageProps}.
 * @param props.image - What it shows.
 * @param props.style - Where it lies.
 * @param props.onLoad - Told once it can be seen.
 * @param props.onError - Told where it can not.
 * @returns The picture.
 */
export default function BlobImage({ image, style, onLoad, onError }: BlobImageProps): ReactElement {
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
