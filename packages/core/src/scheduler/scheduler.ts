import type { ScheduleToken, SubToken } from "./token";

export abstract class Scheduler {
	public abstract get renderDelta(): number;
	public abstract get updateDelta(): number;
	
	public abstract register(token: ScheduleToken<string> | SubToken, callback: ScheduledAction): void | Promise<void>;
	public abstract execute(token: ScheduleToken<string>): void | Promise<void>;

	public start(): void | Promise<void> {}
	public stop(): void | Promise<void> {}
}

export type ScheduledAction = () => void | Promise<void>;