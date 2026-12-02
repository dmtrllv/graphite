import { ResourceManager } from "@graphite/core";

export class Gpu extends ResourceManager {
	public adapter!: GPUAdapter;
	public device!: GPUDevice;

	public override async initialize() {
		const adapter = await navigator.gpu?.requestAdapter();

		if (!adapter)
			throw new Error("WebGPU adapter is not available!");

		this.adapter = adapter;
		this.device = await adapter.requestDevice();
	}

	public override dispose() {
		this.device?.destroy();
	}
}