export const capitalize = (str: string) => str[0]?.toUpperCase() + str.slice(1);

export const toSnakeCase = (str: string, delimiter: string = "_") => str.split("").map((s, i) => {
	if (i !== 0 && s == s.toUpperCase())
		return `${delimiter}${s}`;
	return s;
}).join("").toLowerCase();

export const isAlpha = (str: string) => str.split("").every(c => {
	const code = c.toLowerCase().charCodeAt(0);
	return (code >= 97 && code <= 122);
});

export const isAlphaNumeric = (str: string) => str.split("").every(c => {
	const code = c.toLowerCase().charCodeAt(0);
	return (code >= 97 && code <= 122) || (code >= 48 && code <= 57);
});

export const isNumeric = (str: string) => str.split("").every(c => {
	const code = c.toLowerCase().charCodeAt(0);
	return (code >= 48 && code <= 57);
});