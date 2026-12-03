import { Schedule, Subsystem, SubsystemContext } from "@graphite/core";
import { Gpu } from "@graphite/gpu";
import { RendererConfig } from "./config";
import { RenderView } from "./render-view";
import type { RenderSurface } from "./render-surface";
import { Camera, CameraUBO } from "./camera";
import { assert } from "@graphite/utils";
import { Vec2 } from "@graphite/math";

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

	private get device() {
		return assert.notNull(this._device);
	}

	public readonly views = new Set<RenderView>();
	public readonly cameras = new Map<Camera, CameraUBO>();

	public createView(surface: RenderSurface, camera: Camera | null = null, size: Vec2 = new Vec2()): RenderView {
		const view = new RenderView(this.device, surface, camera, size);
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

				@group(0) @binding(0)
				var<uniform> camera: CameraUniforms;

				@vertex
				fn vertexMain(@builtin(vertex_index) index: u32) -> @builtin(position) vec4f {
					var positions = array<vec3f, 3>(
						vec3f(0.0, 0.7, 0.0),
						vec3f(-0.7, -0.7, 0.0),
						vec3f(0.7, -0.7, 0.0)
					);

					return camera.viewProjection * vec4f(positions[index], 1.0);
				}

				@fragment
				fn fragmentMain() -> @location(0) vec4f {
					return vec4f(0.0, 0.7, 1.0, 1.0);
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
				topology: "triangle-list"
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

			const ubo = assert.notNull(this.cameras.get(view.camera));

			ubo.update(this.device);

			const encoder = this.device.createCommandEncoder();

			const pass = encoder.beginRenderPass({
				colorAttachments: [{
					view: view.target.textureView,
					clearValue: { r: 0.08, g: 0.08, b: 0.08, a: 1 },
					loadOp: "clear",
					storeOp: "store"
				}]
			});

			pass.setBindGroup(0, ubo.bindGroup);
			pass.setPipeline(this.pipeline!);
			pass.draw(3);
			pass.end();

			this.device.queue.submit([encoder.finish()]);
		});
	}
}
