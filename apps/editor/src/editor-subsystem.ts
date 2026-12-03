import { Schedule, Subsystem, SubsystemConfig, SubsystemContext } from "@graphite/core";
import { observable } from "@graphite/reactive";

@SubsystemConfig.register()
export class EditorSubsystemConfig extends SubsystemConfig {

}

@observable
@Subsystem.register({
	id: "graphite.editor",
	name: "Graphite editor",
	config: EditorSubsystemConfig
})
export class EditorSubsystem extends Subsystem {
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

	private renderTicks: number = 0;
	private updateTicks: number = 0;

	private performanceInterval: number | null = null;

	public override initialize(ctx: SubsystemContext): void {
		ctx.scheduler.register(Schedule.Render, () => {
			this.renderTicks++;
		});
		ctx.scheduler.register(Schedule.Update, () => {
			this.updateTicks++;
		});
	}

	public override start(): void | Promise<void> {
		this.performanceInterval = setInterval(() => {
			this._fps = this.renderTicks;
			this._tps = this.updateTicks;
			this.renderTicks = 0;
			this.updateTicks = 0;
		}, 1000);
	}

	public override stop(): void | Promise<void> {
		if (this.performanceInterval !== null)
			clearInterval(this.performanceInterval);
	}
}