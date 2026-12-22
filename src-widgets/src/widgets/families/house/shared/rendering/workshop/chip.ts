/**
 * Getting things to the graphics chip and waiting for it, without holding up the page.
 *
 * @module widgets/families/house/shared/rendering/workshop/chip
 * @remarks
 * three does both when a thing is first drawn, for the whole scene at once: it writes the programs of its surfaces, asks
 * whether they are good and so waits until they are translated, and copies all shapes over. In a scene of a house that
 * is the longest block of all. Here the programs are written one by one, the browser translates them beside the page, and
 * the shapes go over a few at a time. Nothing depends on it: what is missed here three does when it draws.
 */
import {
    BackSide,
    DoubleSide,
    InstancedMesh,
    Mesh,
    MeshDepthMaterial,
    type Camera,
    type Material,
    type Object3D,
    type Scene,
    type WebGLRenderer,
    type WebGLRenderTarget,
} from 'three';

import type { Steps } from '../studio/pictureOrder';

/** How often it is looked whether the chip is done (ms). */
const LOOKING = 2;

/** How much is copied to the chip in one step (bytes). */
const BYTES_AT_ONCE = 600_000;

const aMoment = (): Promise<void> => new Promise(resolve => setTimeout(resolve, LOOKING));

/** What is drawn of a scene. */
function meshesIn(built: Object3D): Mesh[] {
    const meshes: Mesh[] = [];
    built.traverse(one => {
        if (one instanceof Mesh) {
            meshes.push(one as Mesh);
        }
    });
    return meshes;
}

/** How much of a mesh goes to the chip (bytes). */
const sizeOf = (mesh: Mesh): number =>
    [
        ...Object.values(mesh.geometry.attributes),
        ...(mesh instanceof InstancedMesh ? [mesh.instanceMatrix, mesh.instanceColor] : []),
    ].reduce((sum, attribute) => sum + (attribute?.array.byteLength ?? 0), 0);

/** What the extension of that name brings; the types of the DOM do not know it. */
interface KhrParallelShaderCompile {
    readonly COMPLETION_STATUS_KHR: number;
}

/** Where a scene is drawn. */
export interface Stage {
    readonly space: Scene;
    readonly camera: Camera;
    readonly target: WebGLRenderTarget;
}

/** The graphics chip behind a renderer. */
export class Chip {
    readonly #renderer: WebGLRenderer;

    /** What shadows are made of, seen from behind and from both sides, as three does it. */
    readonly #shadows = {
        [BackSide]: new MeshDepthMaterial({ side: BackSide }),
        [DoubleSide]: new MeshDepthMaterial({ side: DoubleSide }),
    } as const;

    /** The kinds of surfaces whose programs are written: a surface that is there many times has another one. */
    readonly #written = new Set<string>();

    /** The programs that are known to be good. */
    readonly #good = new WeakSet<object>();

    readonly #sent = new WeakSet<Mesh>();

    constructor(renderer: WebGLRenderer) {
        this.#renderer = renderer;
        // It would wait for every program to ask how it is; that is done below, once they are ready.
        renderer.debug.checkShaderErrors = false;
    }

    /** Whether the browser took the graphics context away. */
    get isLost(): boolean {
        return this.#renderer.getContext().isContextLost();
    }

    /**
     * Waits until everything it was handed is done, or the context is lost.
     *
     * @yields {void} After every step; a promise where it has to wait.
     */
    *done(): Steps<void> {
        const gl = this.#renderer.getContext() as WebGL2RenderingContext;
        const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        if (fence) {
            // The picture may be given up while it waits.
            try {
                while (!gl.isContextLost() && gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED) {
                    yield aMoment();
                }
            } finally {
                gl.deleteSync(fence);
            }
        }
    }

    /**
     * Writes the programs a scene needs and waits until they are translated.
     *
     * @param built - The scene.
     * @param stage - Where it will be drawn.
     * @yields {void} After every step; a promise where it has to wait.
     */
    *write(built: Object3D, stage: Stage): Steps<void> {
        for (const mesh of meshesIn(built)) {
            const material = mesh.material as Material;
            const kind = `${material.uuid} ${mesh instanceof InstancedMesh}`;
            if (!this.#written.has(kind)) {
                this.#written.add(kind);
                this.compile(mesh, stage);
                yield;
                if (mesh.castShadow) {
                    this.#compileShadow(mesh, material, stage);
                    yield;
                }
            }
        }
        yield* this.#translated();
    }

    /** Writes the programs of what is drawn for a target; without one it is the canvas. */
    compile(mesh: Mesh, { space, camera, target }: Pick<Stage, 'space' | 'camera'> & Partial<Stage>): void {
        this.#renderer.setRenderTarget(target ?? null);
        this.#renderer.compile(mesh, camera, space);
    }

    /**
     * Copies the shapes of a scene over: draws them a few at a time, into a corner of the target.
     *
     * @param built - The scene.
     * @param stage - Where it will be drawn.
     * @yields {void} After every step; a promise where it has to wait.
     */
    *send(built: Object3D, stage: Stage): Steps<void> {
        const { space, camera, target } = stage;
        const all = meshesIn(built);
        const waiting = all.filter(mesh => !this.#sent.has(mesh));
        const { shadowMap } = this.#renderer;
        while (waiting.length && !this.isLost) {
            const now = new Set<Mesh>();
            for (let bytes = 0; waiting.length && bytes < BYTES_AT_ONCE;) {
                const mesh = waiting.pop()!;
                bytes += sizeOf(mesh);
                now.add(mesh);
                this.#sent.add(mesh);
            }
            const wereCulled = all.map(mesh => mesh.frustumCulled);
            all.forEach(mesh => {
                mesh.visible = now.has(mesh);
                mesh.frustumCulled = false;
            });
            target.scissorTest = true;
            target.scissor.set(0, 0, 1, 1);
            shadowMap.autoUpdate = false;
            try {
                this.#renderer.setRenderTarget(target);
                this.#renderer.render(space, camera);
            } finally {
                shadowMap.autoUpdate = true;
                target.scissorTest = false;
                all.forEach((mesh, index) => {
                    mesh.visible = true;
                    mesh.frustumCulled = wereCulled[index];
                });
            }
            yield;
        }
    }

    /** Gives back what it holds. */
    dispose(): void {
        Object.values(this.#shadows).forEach(material => material.dispose());
    }

    /** The program that throws the shadow of a mesh: three draws it without fog. */
    #compileShadow(mesh: Mesh, material: Material, { space, camera, target }: Stage): void {
        const { fog } = space;
        space.fog = null;
        mesh.material = this.#shadows[material.side === DoubleSide ? DoubleSide : BackSide];
        try {
            this.compile(mesh, { space, camera, target });
        } finally {
            mesh.material = material;
            space.fog = fog;
        }
    }

    /**
     * Waits for the programs and looks whether they are good: a bad one would leave its things out of the picture.
     *
     * @yields {void} After every step; a promise where it has to wait.
     */
    *#translated(): Steps<void> {
        const gl = this.#renderer.getContext();
        // Where the browser can not say whether one is ready, asking how it is waits for it.
        const parallel = gl.getExtension('KHR_parallel_shader_compile') as KhrParallelShaderCompile | null;
        const waiting = (this.#renderer.info.programs ?? []).filter(program => !this.#good.has(program));
        for (const program of waiting) {
            const handle = program.program as WebGLProgram;
            while (parallel && !gl.isContextLost() && !gl.getProgramParameter(handle, parallel.COMPLETION_STATUS_KHR)) {
                yield aMoment();
            }
            if (gl.isContextLost()) {
                return;
            }
            if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
                throw new Error('A surface can not be drawn on this device');
            }
            program.getUniforms();
            this.#good.add(program);
            yield;
        }
    }
}
