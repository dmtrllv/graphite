import { Scheduler, ScheduleToken, type ScheduledAction } from "@graphite/core"

export class EngineScheduler extends Scheduler {
	public override register(_token: ScheduleToken<string>, _callback: ScheduledAction): void | Promise<void> {
		
	}
	
	public override execute(_token: ScheduleToken<string>): void | Promise<void> {
		
	}
}