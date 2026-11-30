import type { MatrixType } from "./matrix";
import type { ValueType } from "./value";
import type { VectorType } from "./vector";

export type Type = {
	readonly id: string;
	readonly name: string;
};

export type PrimitiveType =
	| ValueType
	| VectorType
	| MatrixType;