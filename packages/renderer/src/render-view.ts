import type { RenderSurface } from "./render-surface";
import type { RenderTarget } from "./render-target";

export class RenderView {
	public readonly surface: RenderSurface;

	public target: RenderTarget;

	public width: number;
	public height: number;

	public constructor(surface: RenderSurface, width: number = 0, height: number = 0) {
		this.surface = surface;
		this.target = surface.createRenderTarget();
		this.width = width;
		this.height = height;
	}

	public resize(width: number, height: number): void {
		this.width = width;
		this.height = height;
	}

	public dispose() {
		this.target.dispose();
		this.surface.dispose();
	}
	
}
