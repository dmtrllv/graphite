export const extract = <T>(array: T[], filter: (item: T, index: number, array: T[]) => boolean): T[] => {
	const extracted: T[] = [];
	array.forEach((item, i)=> {
		if(filter(item, i, array))
			extracted.push(item);
	});
	extracted.forEach(item => array.splice(array.indexOf(item), 1));
	return extracted;
}