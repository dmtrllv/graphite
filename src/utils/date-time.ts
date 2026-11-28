export class DateTime {
	public readonly timestamp: number;
	public readonly timezone: string;

	public constructor() {
		this.timestamp = Date.now();
		this.timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
	}

	public toString(options: Intl.DateTimeFormatOptions = {}) {
		return new Intl.DateTimeFormat(navigator.language, {
			timeZone: this.timezone,
			...options
		}).format(this.timestamp)
	}
}