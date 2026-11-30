export declare class DateTime {
    readonly timestamp: number;
    readonly timezone: string;
    constructor();
    toString(options?: Intl.DateTimeFormatOptions): string;
}
