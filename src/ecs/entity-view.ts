import type { Arch } from "./arch";
import type { ComponentMap } from "./query";

const VIEW = Symbol();

export abstract class EntityView {
	public static readonly create = (arch: Arch, components: ComponentMap): EntityViewType => {
		const Class = class extends EntityView { };

		let offset = 0;

		for (const key in components) {
			const component = components[key]!;

			Object.defineProperty(Class.prototype, key, {
				value: component.createBufferView(offset),
				enumerable: true
			});

			offset += component.type.bytes;
		}

		return Class;
	}

	private readonly [VIEW]: DataView<ArrayBufferLike>;

	public constructor(view: DataView) {
		this[VIEW] = view;
	}
}

export interface EntityViewType {
	new(view: DataView): EntityView;
}