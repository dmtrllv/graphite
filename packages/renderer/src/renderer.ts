import { dependency, Schedule, Subsystem, SubsystemContext } from "@graphite/core";
import { Gpu, GpuShader, wgsl } from "@graphite/gpu";
import { RendererConfig } from "./config";
import { RenderView } from "./render-view";
import type { RenderSurface } from "./render-surface";
import { Camera, CameraUBO, type CameraProps } from "./camera";
import { assert } from "@graphite/utils";
import { GpuShaderDescription } from "../../gpu/src/wgsl/description";

import { TestShader, TestShader2 } from "./shader-exports";

@Subsystem.register({
	id: "graphite.renderer",
	name: "Graphite Renderer",
	config: RendererConfig
})
export class Renderer extends Subsystem<RendererConfig> {
	private pipeline: GPURenderPipeline | null = null;

	@dependency(Gpu)
	private readonly gpu!: Gpu;

	public semantics = this.gpu.semantics.register("renderer");
	public frameSemantics = this.semantics.register("frame");
	public objectSemantics = this.semantics.register("object");

	private cameraBindGroupLayout: GPUBindGroupLayout = this.gpu.device.createBindGroupLayout({
		entries: [{
			binding: 0,
			visibility: GPUShaderStage.VERTEX,
			buffer: {
				type: "uniform"
			}
		}]
	});

	public readonly views = new Set<RenderView>();
	public readonly cameras = new Map<Camera, CameraUBO>();

	public createView(surface: RenderSurface, camera: Camera | null = null): RenderView {
		const view = new RenderView(this.gpu.device, surface, camera);
		this.views.add(view);
		return view;
	}

	public destroyView(view: RenderView): void {
		this.views.delete(view);
		view.dispose();
	}

	public createCamera(props?: CameraProps): Camera {
		const camera = new Camera(props);
		const layout = assert.notNull(this.cameraBindGroupLayout);
		this.cameras.set(camera, new CameraUBO(camera, this.gpu.device, layout));
		return camera;
	}

	public destroyCamera(camera: Camera) {
		this.views.forEach(v => {
			if (v.camera === camera)
				v.camera = null;
		});
		this.cameras.delete(camera);
	}

	public override async initialize(ctx: SubsystemContext) {
		const shaderDescription = await this.gpu.load(GpuShaderDescription, "test", TestShader);
		const shaderDescription2 = await this.gpu.load(GpuShaderDescription, "test2", TestShader2);
		console.log(shaderDescription2.description);

		const shader = await this.gpu.load(GpuShader, shaderDescription);

		const device = this.gpu.device;

		this.frameSemantics.register("camera", wgsl.struct({
			view: wgsl.mat(4, 4),
			projection: wgsl.mat(4, 4),
			viewProjection: wgsl.mat(4, 4),
		}));

		this.pipeline = device.createRenderPipeline({
			layout: device.createPipelineLayout({
				bindGroupLayouts: [this.cameraBindGroupLayout]
			}),
			vertex: {
				module: shader.module,
				entryPoint: "vertexMain"
			},
			fragment: {
				module: shader.module,
				entryPoint: "fragmentMain",
				targets: [{ format: navigator.gpu.getPreferredCanvasFormat() }]
			},
			primitive: {
				topology: "triangle-strip"
			}
		});

		ctx.scheduler.register(Schedule.Render, this.render);
	}

	public override dispose() {
		Array.from(this.views.values()).forEach(v => this.destroyView(v));
		this.views.clear();
		Array.from(this.cameras.values());
		this.cameras.clear();
	}

	private readonly render = () => {
		const device = this.gpu.device;

		this.views.forEach(view => {
			if (!view.camera)
				return;

			view.surface.update();

			const ubo = assert.notNull(this.cameras.get(view.camera));

			ubo.update(device);

			const encoder = device.createCommandEncoder();

			const pass = encoder.beginRenderPass({
				colorAttachments: [{
					view: view.target.textureView,
					clearValue: { r: 0.02, g: 0.02, b: 0.02, a: 1 },
					loadOp: "clear",
					storeOp: "store"
				}]
			});

			pass.setBindGroup(0, ubo.bindGroup);
			pass.setPipeline(this.pipeline!);
			pass.draw(4);
			pass.end();

			device.queue.submit([encoder.finish()]);
		});
	}
}