import { Schedule, Scheduler, ScheduleToken, type ScheduledAction, type SubToken } from "@graphite/core";

export class EngineScheduler extends Scheduler {
	private readonly schedules = new Map<ScheduleToken<string> | SubToken, Set<ScheduledAction>>();

	private _animationFrame: number | null = null;
	private _lastRenderTick: number = 0;
	private _renderDelta: number = 0;

	private _interval: number | null = null;
	private _lastTick: number = 0;
	private _updateDelta: number = 0;

	public override get renderDelta() {
		return this._renderDelta;
	}
	
	public override get updateDelta() {
		return this._updateDelta;
	}

	public override register(token: ScheduleToken<string> | SubToken, callback: ScheduledAction): void | Promise<void> {
		if (!this.schedules.has(token))
			this.schedules.set(token, new Set());
		this.schedules.get(token)!.add(callback);
	}

	private async executeScheduled(token: ScheduleToken<string> | SubToken) {
		const systems = this.schedules.get(token);
		if (!systems)
			return;
		const results = await Promise.allSettled(systems.values().map(callback => callback()));
		results.filter(r => r.status === "rejected").forEach(r => console.error(r.reason));
	}

	public async execute(token: ScheduleToken<string>) {
		await this.executeScheduled(token.Pre);
		await this.executeScheduled(token);
		await this.executeScheduled(token.Post);
	}

	public override start(): void | Promise<void> {
		this.execute(Schedule.Start);
		this._animationFrame = requestAnimationFrame((now) => {
			// init tick to prevent having a big delta the first frame
			this._lastRenderTick = now;
			this._animationFrame = requestAnimationFrame(this.render);
		});
		this._interval = setInterval(this.tick, 1000 / 120);
	}

	public override stop(): void | Promise<void> {
		this.execute(Schedule.Start);
		if (this._animationFrame !== null)
			cancelAnimationFrame(this._animationFrame);
		if(this._interval !== null)
			clearInterval(this._interval);
	}

	private readonly render = async (now: number) => {
		this._animationFrame = requestAnimationFrame(this.render);
		
		this._renderDelta = now - this._lastRenderTick;
		this._lastRenderTick = now;
		this.execute(Schedule.Render);
	}

	private readonly tick = async () => {
		const now = performance.now();
		this._updateDelta = now - this._lastTick;
		this._lastTick = now;
		this.execute(Schedule.Update);
	}
}