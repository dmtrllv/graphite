import { Scheduler, ScheduleToken, type ScheduledAction } from "@graphite/core"

export class EngineScheduler extends Scheduler {
	public override register(token: ScheduleToken<string>, callback: ScheduledAction): void | Promise<void> {
		throw new Error("Method not implemented.");
	}
	
	public override execute(token: ScheduleToken<string>): void | Promise<void> {
		throw new Error("Method not implemented.");
	}

}