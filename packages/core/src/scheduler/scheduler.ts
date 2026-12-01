import type { ScheduleToken } from "./token";

export abstract class Scheduler {
	public abstract register(token: ScheduleToken<string>, callback: ScheduledAction): void | Promise<void>;
	public abstract execute(token: ScheduleToken<string>): void | Promise<void>;
}

export type ScheduledAction = () => void | Promise<void>;