import { assert } from "@graphite/utils";
import { CanvasRenderTarget, type RenderTarget } from "./render-target";

export abstract class RenderSurface {
	public abstract get width(): number;
	public abstract get height(): number;

	public abstract createRenderTarget(device: GPUDevice): RenderTarget;

	public update() { }

	public dispose() { }
}

export class CanvasRenderSurface extends RenderSurface {
	public readonly canvas: HTMLCanvasElement;

	public get width(): number {
		return this.canvas.width;
	}

	public get height(): number {
		return this.canvas.height;
	}

	public constructor(canvas: HTMLCanvasElement) {
		super();
		this.canvas = canvas;
	}

	public override update(): void {
		const width = Math.max(1, Math.floor(this.canvas.clientWidth * devicePixelRatio));
		const height = Math.max(1, Math.floor(this.canvas.clientHeight * devicePixelRatio));

		if (this.canvas.width !== width || this.canvas.height !== height) {
			this.canvas.width = width;
			this.canvas.height = height;
		}
	}

	public override createRenderTarget(device: GPUDevice): RenderTarget {
		const ctx = assert.notNull(this.canvas.getContext("webgpu"));
		return new CanvasRenderTarget(device, ctx);
	}
}
