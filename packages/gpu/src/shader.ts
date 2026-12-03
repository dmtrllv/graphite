import { Resource } from "@graphite/core";
import { GpuShaderLoader } from "./shader-loader";
import { Gpu } from "./gpu";

@Gpu.register(GpuShaderLoader)
export class GpuShader extends Resource<GpuShaderLoader> {
	public readonly id: string;
	public readonly module: GPUShaderModule;

	public constructor(id: string, module: GPUShaderModule) {
		super();
		this.id = id;
		this.module = module;
	}
}