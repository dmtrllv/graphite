import { Schedule, Subsystem, SubsystemContext } from "@graphite/core";
import { Gpu, GpuSemanticsNamespace, wgsl } from "@graphite/gpu";
import { RendererConfig } from "./config";
import { RenderView } from "./render-view";
import type { RenderSurface } from "./render-surface";
import { Camera, CameraUBO } from "./camera";
import { assert } from "@graphite/utils";

@Subsystem.register({
	id: "graphite.renderer",
	name: "Graphite Renderer",
	config: RendererConfig,
	resources: [Gpu]
})
export class Renderer extends Subsystem<RendererConfig> {
	private _device: GPUDevice | null = null;
	private pipeline: GPURenderPipeline | null = null;
	private _cameraBindGroupLayout: GPUBindGroupLayout | null = null;
	private _semantics: GpuSemanticsNamespace<"renderer"> | null = null;

	private get device() {
		return assert.notNull(this._device);
	}

	public get semantics() {
		return assert.notNull(this._semantics);
	}

	public readonly views = new Set<RenderView>();
	public readonly cameras = new Map<Camera, CameraUBO>();

	public createView(surface: RenderSurface, camera: Camera | null = null): RenderView {
		const view = new RenderView(this.device, surface, camera);
		this.views.add(view);
		return view;
	}

	public destroyView(view: RenderView): void {
		view.dispose();
		this.views.delete(view);
	}

	public createCamera(fov: number = Math.PI / 3, aspect: number = 1, zNear: number = 0.1, zFar: number = 1000): Camera {
		const camera = new Camera(fov, aspect, zNear, zFar);
		const layout = assert.notNull(this._cameraBindGroupLayout);
		this.cameras.set(camera, new CameraUBO(camera, this.device, layout));
		return camera;
	}

	public destroyCamera(camera: Camera) {
		this.views.forEach(v => {
			if (v.camera === camera)
				v.camera = null;
		});
		this.cameras.delete(camera);
	}

	public override initialize(ctx: SubsystemContext) {
		const gpu = ctx.resources.get(Gpu);

		this._device = gpu.device;
		this._semantics = gpu.semantics.register("renderer");

		const frameSemantics = this._semantics.register("frame");

		frameSemantics.register("camera", wgsl.struct({
			view: wgsl.mat(4, 4),
			projection: wgsl.mat(4, 4),
			viewProjection: wgsl.mat(4, 4),
		}));

		this._cameraBindGroupLayout = this._device.createBindGroupLayout({
			entries: [{
				binding: 0,
				visibility: GPUShaderStage.VERTEX,
				buffer: {
					type: "uniform"
				}
			}]
		});

		const shader = this.device.createShaderModule({
			code: `
				struct CameraUniforms {
					view: mat4x4f,
					projection: mat4x4f,
					viewProjection: mat4x4f,
				};

				// todo @bind(renderer.frame.camera)
				@group(0) @binding(0)
				var<uniform> camera: CameraUniforms;

				@vertex
				fn vertexMain(@builtin(vertex_index) index: u32) -> @builtin(position) vec4f {
					var positions = array<vec3f, 4>(
						vec3f(-1, 1, 0.0),
						vec3f(-1, -1, 0.0),
						vec3f(1, 1, 0.0),
						vec3f(1, -1, 0.0),
					);

					return camera.viewProjection * vec4f(positions[index], 1.0);
				}

				@fragment
				fn fragmentMain() -> @location(0) vec4f {
					return vec4f(0.7, 0.6, 0.5, 1.0);
				}
			`
		});

		this.pipeline = this.device.createRenderPipeline({
			layout: this._device.createPipelineLayout({
				bindGroupLayouts: [this._cameraBindGroupLayout]
			}),
			vertex: {
				module: shader,
				entryPoint: "vertexMain"
			},
			fragment: {
				module: shader,
				entryPoint: "fragmentMain",
				targets: [{ format: navigator.gpu.getPreferredCanvasFormat() }]
			},
			primitive: {
				topology: "triangle-strip"
			}
		});

		ctx.scheduler.register(Schedule.Render, this.render);
	}

	public override start() {

	}

	public override stop() {

	}

	public override dispose() {
		Array.from(this.views.values()).forEach(v => this.destroyView(v));
		this.views.clear();
		Array.from(this.cameras.values());
		this.cameras.clear();
	}

	private readonly render = () => {
		if (!this._device)
			return;

		this.views.forEach(view => {
			if (!view.camera)
				return;

			view.surface.update();

			const ubo = assert.notNull(this.cameras.get(view.camera));

			ubo.update(this.device);

			const encoder = this.device.createCommandEncoder();

			const pass = encoder.beginRenderPass({
				colorAttachments: [{
					view: view.target.textureView,
					clearValue: { r: 0.0, g: 0.0, b: 0.0, a: 1 },
					loadOp: "clear",
					storeOp: "store"
				}]
			});

			pass.setBindGroup(0, ubo.bindGroup);
			pass.setPipeline(this.pipeline!);
			pass.draw(4);
			pass.end();

			this.device.queue.submit([encoder.finish()]);
		});
	}
}
