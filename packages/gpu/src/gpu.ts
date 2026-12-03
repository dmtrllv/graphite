import { ResourceManager } from "@graphite/core";
import { assert } from "@graphite/utils";
import { GpuSemanticsRegistry } from "./semantics";
import { GpuShader } from "./shader";

export class Gpu extends ResourceManager {
	public readonly  semantics: GpuSemanticsRegistry = new GpuSemanticsRegistry();
	
	private _adapter: GPUAdapter | null = null;
	private _device: GPUDevice | null = null;
	private _shaders: Map<string, GpuShader> = new Map();

	public get adapter() { return assert.notNull(this._adapter); }
	public get device() { return assert.notNull(this._device); }

	public override async initialize() {
		const adapter = await navigator.gpu?.requestAdapter();

		if (!adapter)
			throw new Error("WebGPU adapter is not available!");

		this._adapter = adapter;
		this._device = await adapter.requestDevice();
	}

	public compileShader(id: string, source: string): GpuShader {
		if(!this._shaders.has(id))
			this._shaders.set(id, new GpuShader(id, source));
		return this._shaders.get(id)!;
	}
	
	public getShader(id: string): GpuShader | null {
		return this._shaders.get(id) || null;
	}

	public override dispose() {
		this.device?.destroy();
	}
}