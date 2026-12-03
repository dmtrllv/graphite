import { Vec2, type ReadonlyVec2 } from "@graphite/math";
import type { Camera } from "./camera";
import type { RenderSurface } from "./render-surface";
import type { RenderTarget } from "./render-target";

export class RenderView {
	public readonly surface: RenderSurface;

	public target: RenderTarget;
	public camera: Camera | null;

	public constructor(device: GPUDevice, surface: RenderSurface, camera: Camera | null = null) {
		this.surface = surface;
		this.target = surface.createRenderTarget(device);
		this.camera = camera;
	}

	public dispose() {
		this.target.dispose();
		this.surface.dispose();
	}
}
