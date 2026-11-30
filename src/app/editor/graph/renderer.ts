import { observable } from "@reactive";

@observable
export class GraphRenderer {
	private canvas: HTMLCanvasElement | null = null;

	@observable
	public accessor offset: [number, number] = [0, 0];

	@observable
	public accessor scale: number = 1;


	public initialize(canvas: HTMLCanvasElement) {
		if (this.canvas) {
			console.warn(`Canvas is already initialized!`);
			return;
		}
		this.canvas = canvas;
	}

	public dispose() {
		this.canvas = null;
	}

	public render() {
		if (!this.canvas)
			return;
	}
}