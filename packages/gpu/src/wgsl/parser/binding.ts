import type { SourceIter } from "./iter";
import { parseWgslType } from "./type";

export const parseWgslBinding = (iter: SourceIter) => {
	const binding = iter.collectWhile(c => c !== ')');
	iter.next();
	while (iter.nextIf("@")) {
		iter.skipWhile(c => c !== ')');
		iter.next();
	}
	iter.expect("var");
	let storage: string | null = null;
	if (iter.nextIf("<")) {
		storage = iter.collectWhile(c => c !== ">");
		iter.next();
	}
	const name = iter.collectWhile(c => c !== ":");
	iter.next();
	const type = parseWgslType(iter);
	return { name, type, binding };
}