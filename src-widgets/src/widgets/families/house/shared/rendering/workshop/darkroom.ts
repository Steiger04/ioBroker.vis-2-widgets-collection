/**
 * Where a scene becomes a picture: many passes, each from a slightly other point of the sun, of the sky and of a pixel,
 * and their mean.
 *
 * @module widgets/families/house/shared/rendering/workshop/darkroom
 * @remarks
 * That is all there is to soft shadows, the light in the corners and smooth edges: no pass is anything but a plain
 * picture with hard shadows. The points are spread evenly over the passes instead of thrown at random, so what is left of
 * a few dozen passes is smooth and has no grain.
 */
import {
    AddEquation,
    BasicShadowMap,
    BufferGeometry,
    Camera,
    Color,
    CustomBlending,
    DirectionalLight,
    Float32BufferAttribute,
    Fog,
    HalfFloatType,
    HemisphereLight,
    LinearFilter,
    LinearMipmapLinearFilter,
    Mesh,
    OneFactor,
    PerspectiveCamera,
    Scene as Space,
    ShaderMaterial,
    Vector2,
    Vector3,
    WebGLRenderer,
    WebGLRenderTarget,
    type Object3D,
} from 'three';

import type { Rect } from '../../drawing/places';
import type { BoxSize, Eye } from '../pictureSpace';
import type { Steps } from '../studio/pictureOrder';
import type { Light } from './look/light';
import { makeSky, setSky } from './sky';

/** What a picture may cost. */
export interface Effort {
    /** How many passes it is the mean of. */
    readonly passes: number;
    /** The edge of the shadow maps in pixels: of the sun, and of the sky. */
    readonly shadows: readonly [sun: number, dome: number];
}

/** A scene that is built, and what of it is to be seen. */
export interface Exposure {
    readonly built: Object3D;
    readonly light: Light;
    readonly eye: Eye;
    readonly cutout: Rect;
    readonly pixels: BoxSize;
}

const NEAR = 400;
const FAR = 9000;

/** How far the lights stand from what they light. */
const REACH = 2600;

const SCREEN = 'varying vec2 vAt; void main() { vAt = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

/** Draws over everything there is, whatever stands before it. */
const flat = { vertexShader: SCREEN, depthTest: false, depthWrite: false } as const;

const makeSum = (): ShaderMaterial =>
    new ShaderMaterial({
        ...flat,
        uniforms: { pass: { value: null }, share: { value: 1 } },
        // A single gleam must not outweigh all other passes.
        fragmentShader: `
            uniform sampler2D pass; uniform float share; varying vec2 vAt;
            void main() { gl_FragColor = vec4(min(texture2D(pass, vAt).rgb, vec3(12.0)) * share, share); }`,
        blending: CustomBlending,
        blendEquation: AddEquation,
        blendSrc: OneFactor,
        blendDst: OneFactor,
        blendSrcAlpha: OneFactor,
        blendDstAlpha: OneFactor,
    });

/** From light to colours: exposed, rounded off where it is brightest (Khronos PBR Neutral), as a screen shows it. */
const makePrint = (): ShaderMaterial =>
    new ShaderMaterial({
        ...flat,
        uniforms: { sum: { value: null }, exposure: { value: 1 }, glow: { value: 0 }, pixel: { value: new Vector2() } },
        fragmentShader: `
            uniform sampler2D sum; uniform float exposure, glow; uniform vec2 pixel; varying vec2 vAt;
            vec3 mean(vec2 at, float level) { vec4 all = textureLod(sum, at, level); return all.rgb / max(all.a, 1e-4); }
            vec3 neutral(vec3 color) {
                float start = 0.76, less = 0.15;
                float least = min(color.r, min(color.g, color.b));
                // A third of what a photograph takes from the shadows: a picture on a wall stays light in them.
                color -= (least < 0.08 ? least - 6.25 * least * least : 0.04) * 0.33;
                float peak = max(color.r, max(color.g, color.b));
                if (peak < start) return color;
                float rest = 1.0 - start, rounded = 1.0 - rest * rest / (peak + rest - start);
                color *= rounded / peak;
                return mix(color, vec3(rounded), 1.0 - 1.0 / (less * (peak - rounded) + 1.0));
            }
            float hash(vec2 at) { return fract(sin(dot(at, vec2(12.9898, 78.233))) * 43758.5453); }
            void main() {
                vec3 color = mean(vAt, 0.0), shine = vec3(0.0);
                for (int ring = 0; ring < 3; ring++) {
                    float level = 2.0 + float(ring), reach = 1.6 * exp2(level);
                    for (int i = 0; i < 8; i++) {
                        float way = (float(i) + 0.5 * float(ring)) * 0.7853982;
                        shine += max(mean(vAt + vec2(cos(way), sin(way)) * reach * pixel, level) - 0.8, 0.0) / (8.0 * float(ring + 1));
                    }
                }
                color = neutral((color + shine * glow) * exposure);
                color = mix(color, color * color * (3.0 - 2.0 * color), 0.05);
                color = mix(color * 12.92, 1.055 * pow(max(color, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, color));
                // Half a step of a colour to and fro: the sky has no bands.
                gl_FragColor = vec4(color + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
            }`,
    });

/** A point of a pass, 0 to 1, spread evenly over all of them, whatever their number; each axis has a way of its own. */
const spread = (pass: number, axis: number): number =>
    (0.5 + (pass + 1) * [0.7548776662, 0.5698402909, 0.8191725134, 0.6710436067, 0.5497004779, 0.9][axis]) % 1;

/** Where scenes become pictures. */
export class Darkroom {
    readonly canvas = document.createElement('canvas');

    readonly #renderer: WebGLRenderer;

    readonly #space = new Space();

    readonly #camera = new PerspectiveCamera();

    readonly #sun: DirectionalLight;

    readonly #dome: DirectionalLight;

    readonly #bounce = new HemisphereLight();

    readonly #screen = new Space();

    readonly #sheet: Mesh;

    readonly #sky = makeSky(SCREEN);

    readonly #sum = makeSum();

    readonly #print = makePrint();

    readonly #pass = new WebGLRenderTarget(1, 1, { type: HalfFloatType });

    /** The sky, painted once for all passes. */
    readonly #backdrop = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });

    readonly #mean = new WebGLRenderTarget(1, 1, {
        type: HalfFloatType,
        depthBuffer: false,
        generateMipmaps: true,
        minFilter: LinearMipmapLinearFilter,
        magFilter: LinearFilter,
    });

    readonly #effort: Effort;

    constructor(effort: Effort) {
        this.#effort = effort;
        this.#renderer = new WebGLRenderer({ canvas: this.canvas, powerPreference: 'low-power' });
        this.#renderer.setPixelRatio(1);
        this.#renderer.autoClear = false;
        this.#renderer.shadowMap.enabled = true;
        this.#renderer.shadowMap.type = BasicShadowMap;
        const [sun, dome] = effort.shadows;
        this.#sun = this.#shadowing(sun);
        this.#dome = this.#shadowing(dome);
        this.#space.add(this.#bounce);
        this.#space.background = this.#backdrop.texture;
        const geometry = new BufferGeometry();
        geometry.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
        geometry.setAttribute('uv', new Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
        this.#sheet = new Mesh(geometry);
        this.#sheet.frustumCulled = false;
        this.#screen.add(this.#sheet);
    }

    /**
     * Makes the picture, pass by pass. It stands on the {@link canvas} until the page draws the next time.
     *
     * @param exposure - The scene and what of it is to be seen.
     */
    *expose(exposure: Exposure): Steps<void> {
        const { built, light, pixels } = exposure;
        this.#renderer.setSize(pixels.width, pixels.height, false);
        this.#pass.setSize(pixels.width, pixels.height);
        this.#backdrop.setSize(pixels.width, pixels.height);
        this.#mean.setSize(pixels.width, pixels.height);
        this.#setLight(exposure);
        this.#space.add(built);
        try {
            const { passes } = this.#effort;
            this.#over(this.#sky, this.#backdrop);
            for (let pass = 0; pass < passes; pass++) {
                this.#take(pass, passes, exposure);
                yield;
            }
            const { uniforms } = this.#print;
            uniforms.sum.value = this.#mean.texture;
            uniforms.exposure.value = light.exposure;
            uniforms.glow.value = light.glow;
            (uniforms.pixel.value as Vector2).set(1 / pixels.width, 1 / pixels.height);
            this.#over(this.#print, null);
        } finally {
            this.#space.remove(built);
        }
    }

    /** Whether the browser took the graphics context away: then the canvas is empty. */
    get isLost(): boolean {
        return this.#renderer.getContext().isContextLost();
    }

    /** Gives back what it holds of the graphics chip. */
    dispose(): void {
        [this.#sun, this.#dome].forEach(light => light.dispose());
        [this.#sky, this.#sum, this.#print].forEach(material => material.dispose());
        [this.#pass, this.#backdrop, this.#mean].forEach(target => target.dispose());
        this.#sheet.geometry.dispose();
        this.#renderer.dispose();
        this.#renderer.forceContextLoss();
    }

    /** A light far away that throws a shadow. */
    #shadowing(edge: number): DirectionalLight {
        const light = new DirectionalLight();
        light.castShadow = true;
        light.shadow.mapSize.set(edge, edge);
        light.shadow.bias = -0.0008;
        light.shadow.normalBias = 2.4;
        this.#space.add(light, light.target);
        return light;
    }

    #setLight({ light, eye, cutout }: Exposure): void {
        const { sun, dome, bounce, haze } = light;
        this.#sun.color.set(sun.color);
        this.#sun.intensity = sun.power;
        this.#dome.intensity = dome.power;
        this.#bounce.color.set(bounce.above);
        this.#bounce.groundColor.set(bounce.below);
        this.#bounce.intensity = bounce.power;
        this.#space.fog = new Fog(haze.color, eye.away + haze.from, eye.away + haze.to);

        const middle = cutout.x + cutout.width / 2;
        const half = Math.max(560, Math.min(cutout.width, cutout.height * 2.4) / 2 + 120);
        for (const light of [this.#sun, this.#dome]) {
            light.target.position.set(middle, 120, -160);
            Object.assign(light.shadow.camera, { left: -half, right: half, top: half, bottom: -half });
            Object.assign(light.shadow.camera, { near: 200, far: REACH * 2 });
            light.shadow.camera.updateProjectionMatrix();
        }

        setSky(this.#sky, light, cutout.width / cutout.height);
    }

    #take(pass: number, passes: number, { light: { sun, dome }, eye, cutout, pixels }: Exposure): void {
        const from = new Vector3(...sun.from).normalize();
        const way = spread(pass, 2) * Math.PI * 2;
        const off = Math.sqrt(spread(pass, 3)) * sun.wide;
        from.x += Math.cos(way) * off;
        from.y += Math.sin(way) * off;
        this.#sun.position.copy(this.#sun.target.position).addScaledVector(from.normalize(), REACH);

        // Over the dome, more of it from above, as a flat ground takes it.
        const round = spread(pass, 4) * Math.PI * 2;
        const up = Math.sqrt(1 - ((pass + 0.5) / passes) * 0.94);
        const out = Math.sqrt(1 - up * up);
        this.#dome.position
            .copy(this.#dome.target.position)
            .addScaledVector(new Vector3(Math.cos(round) * out, up, Math.sin(round) * out), REACH);
        this.#dome.color.set(dome.horizon).lerp(new Color(dome.zenith), up);

        this.#look(eye, cutout, [
            ((spread(pass, 0) - 0.5) * 1.1 * cutout.width) / pixels.width,
            ((spread(pass, 1) - 0.5) * 1.1 * cutout.height) / pixels.height,
        ]);
        this.#renderer.setRenderTarget(this.#pass);
        this.#renderer.clearDepth();
        this.#renderer.render(this.#space, this.#camera);

        const { uniforms } = this.#sum;
        uniforms.pass.value = this.#pass.texture;
        uniforms.share.value = 1 / passes;
        if (!pass) {
            this.#renderer.setRenderTarget(this.#mean);
            this.#renderer.setClearColor(0, 0);
            this.#renderer.clear();
        }
        this.#over(this.#sum, this.#mean);
    }

    /** Looks through the cutout, straight ahead, moved by a part of a pixel. */
    #look(eye: Eye, cutout: Rect, [x, y]: readonly [number, number]): void {
        const near = NEAR / eye.away;
        const left = (cutout.x + x - eye.x) * near;
        const top = (-cutout.y + y - eye.up) * near;
        const camera = this.#camera;
        camera.position.set(eye.x, eye.up, eye.away);
        camera.projectionMatrix.makePerspective(
            left,
            left + cutout.width * near,
            top,
            top - cutout.height * near,
            NEAR,
            FAR,
        );
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
        camera.updateMatrixWorld();
    }

    /** Draws a material over a whole picture. */
    #over(material: ShaderMaterial, target: WebGLRenderTarget | null): void {
        this.#sheet.material = material;
        this.#renderer.setRenderTarget(target);
        this.#renderer.render(this.#screen, new Camera());
    }
}
