export class GpuShader {
	public readonly id: string;
	public readonly source: string;
	
	public constructor(id: string, source: string) {
		this.id = id;
		this.source = source;
	}
}