import { dependency, Schedule, Subsystem, SubsystemContext } from "@graphite/core";
import { Renderer, Camera, CanvasRenderSurface, RenderView } from "@graphite/renderer";
import { Vec3 } from "@graphite/math";
import { observable } from "@graphite/reactive";
import { assert } from "@graphite/utils";

@observable
@Subsystem.register({
	id: "graphite.editor.scene_viewport",
	name: "Scene Viewport"
})
export class SceneViewport extends Subsystem {
	private performanceInterval: number | null = null;

	private _renderTicks: number = 0;
	private _updateTicks: number = 0;

	@observable
	private accessor _fps = 0;

	@observable
	private accessor _tps = 0;

	public get fps() {
		return this._fps;
	}

	public get tps() {
		return this._tps;
	}

	@dependency(Renderer)
	private readonly renderer!: Renderer;

	private _camera: Camera | null = null;
	private _surface: CanvasRenderSurface | null = null;
	private _view: RenderView | null = null;

	public get camera(): Camera {
		return assert.notNull(this._camera);
	}

	public override initialize(ctx: SubsystemContext): void {
		this._camera = this.renderer.createCamera({ position: new Vec3(0, 0, 10) });
		ctx.scheduler.register(Schedule.Render, () => {
			const r = this.camera.rotation;
			r.z += 0.01;
			this.camera.rotation = r;
			this._renderTicks++;
		});
		ctx.scheduler.register(Schedule.Update, () => { this._updateTicks++; });
	}

	public override start(): void | Promise<void> {
		this.performanceInterval = setInterval(() => {
			this._fps = this._renderTicks;
			this._tps = this._updateTicks;
			this._renderTicks = 0;
			this._updateTicks = 0;
		}, 1000);
	}

	public override stop(): void | Promise<void> {
		if (this.performanceInterval !== null)
			clearInterval(this.performanceInterval);
	}

	public connectRenderer(canvas: HTMLCanvasElement) {
		this._surface = new CanvasRenderSurface(canvas);
		this._view = this.renderer.createView(this._surface, this.camera);
	}

	public disconnectRenderer() {
		if (this._view) {
			this.renderer.destroyView(this._view);
			this._view = null;
		}
		this._surface?.dispose();
		this._surface = null;
	}
}