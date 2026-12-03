import { ResourceManager } from "@graphite/core";
import { assert } from "@graphite/utils";
import { GpuSemanticsRegistry } from "./semantics";

export class Gpu extends ResourceManager {
	public readonly semantics: GpuSemanticsRegistry = new GpuSemanticsRegistry();

	private _adapter: GPUAdapter | null = null;
	private _device: GPUDevice | null = null;

	public get adapter() { return assert.notNull(this._adapter); }
	public get device() { return assert.notNull(this._device); }

	public override async initialize() {
		const adapter = await navigator.gpu?.requestAdapter();

		if (!adapter)
			throw new Error("WebGPU adapter is not available!");

		this._adapter = adapter;
		this._device = await adapter.requestDevice();
	}

	public override async dispose() {
		await super.dispose();
		this._device?.destroy();
	}
}