
import { Subsystem, SubsystemContext } from "@graphite/core";
import { Gpu } from "@graphite/gpu";
import { RendererConfig } from "./config";
import { RenderView } from "./render-view";
import type { RenderSurface } from "./render-surface";

@Subsystem.register({
	id: "graphite.renderer",
	name: "Graphite Renderer",
	config: RendererConfig,
	resources: [Gpu]
})
export class Renderer extends Subsystem<RendererConfig> {
	private device!: GPUDevice;
	private canvas!: HTMLCanvasElement;
	private context!: GPUCanvasContext;
	private pipeline!: GPURenderPipeline;
	private frame: number | undefined;

	public readonly views = new Set<RenderView>();

	public createView(surface: RenderSurface): RenderView {
		const view = new RenderView(surface);
		this.views.add(view);
		return view;
	}

	public destroyView(view: RenderView): void {
		view.dispose();
		this.views.delete(view);
	}

	public override initialize(ctx: SubsystemContext) {
		const gpu = ctx.resources.get(Gpu);

		this.device = gpu.device;
		this.canvas = document.createElement("canvas");

		this.canvas.style.position = "fixed";
		this.canvas.style.inset = "0";
		this.canvas.style.width = "100%";
		this.canvas.style.height = "100%";
		this.canvas.style.zIndex = "10000";

		document.body.append(this.canvas);

		const context = this.canvas.getContext("webgpu") as GPUCanvasContext;

		if (!context)
			throw new Error("Failed to create WebGPU canvas context!");

		this.context = context;

		const format = navigator.gpu.getPreferredCanvasFormat();

		this.context.configure({
			device: this.device,
			format,
			alphaMode: "opaque"
		});

		const shader = this.device.createShaderModule({
			code: `
				@vertex
				fn vertexMain(@builtin(vertex_index) index: u32) -> @builtin(position) vec4f {
					var positions = array<vec2f, 3>(
						vec2f(0.0, 0.7),
						vec2f(-0.7, -0.7),
						vec2f(0.7, -0.7)
					);

					return vec4f(positions[index], 0.0, 1.0);
				}

				@fragment
				fn fragmentMain() -> @location(0) vec4f {
					return vec4f(0.0, 0.7, 1.0, 1.0);
				}
			`
		});

		this.pipeline = this.device.createRenderPipeline({
			layout: "auto",
			vertex: {
				module: shader,
				entryPoint: "vertexMain"
			},
			fragment: {
				module: shader,
				entryPoint: "fragmentMain",
				targets: [{ format }]
			},
			primitive: {
				topology: "triangle-list"
			}
		});
	}

	public override start() {
		this.frame = requestAnimationFrame(this.render);
	}

	public override stop() {
		if (this.frame !== undefined)
			cancelAnimationFrame(this.frame);

		this.frame = undefined;
	}

	public override dispose() {
		Array.from(this.views.values()).forEach(v => this.destroyView(v));
		this.views.clear();
		this.context.unconfigure();
		this.canvas.remove();
	}

	private readonly render = () => {
		const width = Math.max(1, Math.floor(this.canvas.clientWidth * devicePixelRatio));
		const height = Math.max(1, Math.floor(this.canvas.clientHeight * devicePixelRatio));

		if (this.canvas.width !== width || this.canvas.height !== height) {
			this.canvas.width = width;
			this.canvas.height = height;
		}

		const encoder = this.device.createCommandEncoder();

		const pass = encoder.beginRenderPass({
			colorAttachments: [{
				view: this.context.getCurrentTexture().createView(),
				clearValue: { r: 0.08, g: 0.08, b: 0.08, a: 1 },
				loadOp: "clear",
				storeOp: "store"
			}]
		});

		pass.setPipeline(this.pipeline);
		pass.draw(3);
		pass.end();

		this.device.queue.submit([encoder.finish()]);

		this.frame = requestAnimationFrame(this.render);
	}
}
