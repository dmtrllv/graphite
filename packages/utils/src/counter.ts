export class Counter {
	private _next: number = 0;

	public get current() { return this._next - 1; }

	public get next() { return this._next++; }
}