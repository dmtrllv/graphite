import { Vec2, type ReadonlyVec2 } from "@graphite/math";
import type { Camera } from "./camera";
import type { RenderSurface } from "./render-surface";
import type { RenderTarget } from "./render-target";

export class RenderView {
	public readonly surface: RenderSurface;

	public target: RenderTarget;
	public camera: Camera | null;

	private _size: Vec2;
	private _newSize: Vec2;
	
	public get size(): ReadonlyVec2 {
		return this._size;
	}

	public constructor(device: GPUDevice, surface: RenderSurface, camera: Camera | null = null, size: Vec2 = new Vec2()) {
		this.surface = surface;
		this.target = surface.createRenderTarget(device);
		this.camera = camera;
		this._size = size;
		this._newSize = size;
	}

	public resize(size: Vec2) {
		this._newSize = size;
	}

	public dispose() {
		this.target.dispose();
		this.surface.dispose();
	}
}
