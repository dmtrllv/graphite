import type { Arch } from "./arch";
import { defineView } from "./component";
import type { ComponentMap } from "./query";

export abstract class EntityView {
	public static readonly create = (arch: Arch, components: ComponentMap): EntityViewType => {
		const offsets: Record<number, number> = {};
		const baseOffset = { value: 0 };

		let offset = 0;

		for (const component of arch.components) {
			offsets[component.bitmask] = offset;
			offset += component.type.bytes;
		}

		const views = Object.entries(components).map(([key, component]) => ({
			key,
			view: component.createBufferView(offsets[component.bitmask]!, baseOffset)
		}));

		return class extends EntityView {
			public constructor(view: DataView) {
				super();

				for (const item of views)
					defineView(this, item.key, item.view, view);
			}

			public setOffset(offset: number) {
				baseOffset.value = offset;
			}
		} as any;
	};

	public constructor() {}

	public abstract setOffset(offset: number): void;
}

export interface EntityViewType {
	new(view: DataView): EntityView;
}