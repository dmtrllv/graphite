export abstract class RenderTarget {
	public constructor(_device: GPUDevice) { }
	public abstract get textureView(): GPUTextureView;
	public dispose() { }
}

export class CanvasRenderTarget extends RenderTarget {
	public readonly ctx: GPUCanvasContext;

	public constructor(device: GPUDevice, ctx: GPUCanvasContext) {
		super(device);
		this.ctx = ctx;
		this.ctx.configure({
			device: device,
			format: navigator.gpu.getPreferredCanvasFormat(),
			alphaMode: "opaque"
		});
	}

	public override get textureView(): GPUTextureView {
		return this.ctx.getCurrentTexture().createView();
	}

	public override dispose(): void {
		this.ctx.unconfigure();
	}
}