export const capitalize = (str: string) => str[0]?.toUpperCase() + str.slice(1);

export const toSnakeCase = (str: string, delimiter: string = "_") => str.split("").map((s, i) => {
	if(i !== 0 && s == s.toUpperCase())
		return `${delimiter}${s}`;
	return s;
}).join("").toLowerCase();