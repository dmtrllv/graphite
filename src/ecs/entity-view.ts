import type { Arch } from "./arch";
import { defineView, type Component } from "./component";
import type { ComponentMap } from "./query";

const VIEW = Symbol();

export abstract class EntityView {
	public static readonly create = (arch: Arch, components: ComponentMap): EntityViewType => {
		const offsets = new Map<Component, number>();

		let offset = 0;

		for (const component of arch.components) {
			offsets.set(component, offset);
			offset += component.type.bytes;
		}

		const views = Object.entries(components).map(([key, component]) => ({
			key,
			view: component.createBufferView(offsets.get(component)!)
		}));

		return class extends EntityView {
			public constructor(view: DataView) {
				super(view);

				for (const item of views)
					defineView(this, item.key, item.view, view);
			}
		};
	};

	private readonly [VIEW]: DataView<ArrayBufferLike>;

	public constructor(view: DataView) {
		this[VIEW] = view;
	}
}

export interface EntityViewType {
	new(view: DataView): EntityView;
}