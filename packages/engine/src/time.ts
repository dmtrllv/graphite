import { Schedule, Subsystem, SubsystemContext } from "@graphite/core";

@Subsystem.register({
	id: "graphite.time",
	name: "Time",
})
export class Time extends Subsystem {
	private _frameCount = 0;
	private _tickCount = 0;

	private _lastRenderTick: number = 0;
	private _renderDelta: number = 0;

	private _lastUpdateTick: number = 0;
	private _updateDelta: number = 0;

	public get frameCount() { return this._frameCount; }
	public get tickCount() { return this._tickCount; }

	public get delta() { return this._renderDelta; }
	public get tickDelta() { return this._updateDelta; }

	public override initialize(ctx: SubsystemContext): void {
		ctx.scheduler.register(Schedule.Start.Post, () => {
			const now = performance.now();
			this._lastRenderTick = now;
			this._lastUpdateTick = now;
		});

		ctx.scheduler.register(Schedule.Render.Pre, () => {
			const now = performance.now();
			this._renderDelta = now - this._lastRenderTick;
			this._lastRenderTick = now;
		});

		ctx.scheduler.register(Schedule.Update.Pre, () => {
			const now = performance.now();
			this._updateDelta = now - this._lastUpdateTick;
			this._lastUpdateTick = now;
		});

		ctx.scheduler.register(Schedule.Render.Post, () => {
			this._frameCount++;
		});

		ctx.scheduler.register(Schedule.Update.Post, () => {
			this._tickCount++;
		});
	}
}