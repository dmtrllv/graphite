import type { WgslStruct } from "./wgsl/types";

export type GpuSemanticId<Namespace extends string = string, Group extends string = string, Name extends string = string> = `${Namespace}.${Group}.${Name}`;

export type GpuSemantic<Name extends GpuSemanticId> = {
	readonly name: Name;
	readonly type: WgslStruct;
};

export class GpuSemanticsRegistry {
	private readonly _namespaces = new Map<string, GpuSemanticsNamespace<string>>();

	public register<T extends string>(namespace: T): GpuSemanticsNamespace<T> {
		if (!this._namespaces.has(namespace))
			this._namespaces.set(namespace, new GpuSemanticsNamespace(namespace));
		return this._namespaces.get(namespace)! as GpuSemanticsNamespace<T>;
	}

	public getNamespace<Namespace extends string>(namespace: Namespace): GpuSemanticsNamespace<Namespace> | undefined {
		return this._namespaces.get(namespace) as GpuSemanticsNamespace<Namespace> | undefined;
	}

	public getGroup<Namespace extends string, Group extends string>(namespace: Namespace, name: Group): GpuSemanticsGroup<Namespace, Group> | undefined {
		return this._namespaces.get(namespace)?.getGroup(name) as GpuSemanticsGroup<Namespace, Group> | undefined;
	}

	public getsemantic<Namespace extends string, Group extends string, T extends string>(namespace: Namespace, group: Group, name: T): GpuSemantic<GpuSemanticId<Namespace, Group, T>> | undefined {
		return this.getGroup(namespace, group)?.get(name) as GpuSemantic<GpuSemanticId<Namespace, Group, T>> | undefined;
	}
}

export class GpuSemanticsNamespace<Name extends string> {
	public readonly name: Name;
	private readonly _groups = new Map<string, GpuSemanticsGroup<Name, string>>();

	public constructor(name: Name) {
		this.name = name;
	}

	public register<Group extends string>(group: Group): GpuSemanticsGroup<Name, Group> {
		if (!this._groups.has(group))
			this._groups.set(group, new GpuSemanticsGroup(this.name, group));
		return this._groups.get(group)! as GpuSemanticsGroup<Name, Group>;
	}

	public getGroup<Group extends string>(name: Group): GpuSemanticsGroup<Name, Group> | undefined {
		return this._groups.get(name) as GpuSemanticsGroup<Name, Group> | undefined;
	}

	public getsemantic<Group extends string, T extends string>(group: Group, name: T): GpuSemantic<GpuSemanticId<Name, Group, T>> | undefined {
		return this._groups.get(group)?.get(name) as GpuSemantic<GpuSemanticId<Name, Group, T>> | undefined;
	}
}

export type GpuSemanticGroupId<Namespace extends string, Group extends string> = `${Namespace}.${Group}`;

export class GpuSemanticsGroup<Namespace extends string, Name extends string> {
	public readonly name: GpuSemanticGroupId<Namespace, Name>;
	private readonly _semantics = new Map<string, GpuSemantic<GpuSemanticId>>();

	public constructor(namespace: Namespace, name: Name) {
		this.name = `${namespace}.${name}`;
	}

	public register<T extends string>(name: T, type: WgslStruct): GpuSemantic<GpuSemanticId<Namespace, Name, T>> {
		if (!this._semantics.has(name))
			this._semantics.set(name, { name: `${this.name}.${name}`, type });
		return this._semantics.get(name)! as GpuSemantic<GpuSemanticId<Namespace, Name, T>>;
	}

	public get<T extends string>(name: T): GpuSemantic<GpuSemanticId<Namespace, Name, T>> | undefined {
		return this._semantics.get(name) as GpuSemantic<GpuSemanticId<Namespace, Name, T>> | undefined;
	}
}