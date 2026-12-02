export abstract class RenderTarget {
	public abstract get view(): GPUTextureView;
	
	public dispose() {}
}

export class CanvasRenderTarget extends RenderTarget {
	public readonly ctx: GPUCanvasContext;
	
	public constructor(ctx: GPUCanvasContext) {
		super()
		this.ctx = ctx;
	}

	public override get view(): GPUTextureView {
		return this.ctx.getCurrentTexture().createView();
	}

	public override dispose(): void {
		this.ctx.unconfigure();
	}
}