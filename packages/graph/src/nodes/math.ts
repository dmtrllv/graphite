//import { createEnum, type EnumType } from "@graphite/utils";
//import { Node } from "../node";
//import { ValueType } from "../types";

//export const MathCategory = Node.createCategory("Math");

//export const BinOp = createEnum(
//	"add",
//	"sub",
//	"mul",
//	"div"
//);

//export type BinOp = EnumType<typeof BinOp>;

//@Node.register("core.math.binary", MathCategory, "Binary")
//export class BinOpNode extends Node<BinOpNodeProps> {
//	public override get inputTypes() {
//		return {
//			a: ValueType,
//			b: ValueType,
//		};
//	}

//	public override get outputTypes() { 
//		return {
//			value: ValueType
//		};
//	}

//	public override get defaultState() {
//		return {
//			a: 0,
//			b: 0,
//		};
//	}
	
//	public override get name(): string {
//		return `Math`;
//	}
//}

//export type BinOpNodeProps = {
//	a: number;
//	b: number;
//	op: BinOp;
//};