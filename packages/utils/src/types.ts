export type KeysOfType<T, U> = { [K in keyof T]: T[K] extends U ? K : never }[keyof T];
export type RequiredKeys<T> = Exclude<KeysOfType<T, Exclude<T[keyof T], undefined>>, undefined>;
export type OptionalKeys<T> = Exclude<keyof T, RequiredKeys<T>>;

export type Alphabet =
	| "a" | "b" | "c" | "d" | "e" | "f" | "g" | "h" | "i" | "j" | "k" | "l" | "m"
	| "n" | "o" | "p" | "q" | "r" | "s" | "t" | "u" | "v" | "w" | "x" | "y" | "z";

export type Numeric =
	| "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9";

export type AlphaNumeric = Alphabet | Numeric;

export type UUID = `${string}-${string}-${string}-${string}-${string}`;

export type IfEquals<T, U, Y = unknown, N = never> =
	(<G>() => G extends T ? 1 : 2) extends
	(<G>() => G extends U ? 1 : 2) ? Y : N;

export type Widen<T> =
	T extends number ? number :
	T extends string ? string :
	T extends boolean ? boolean :
	T extends bigint ? bigint :
	T extends ReadonlyArray<infer U> ? ReadonlyArray<Widen<U>> :
	T extends Array<infer U> ? Array<Widen<U>> :
	{ [K in keyof T]: Widen<T[K]> };
	
export type PropertyDecoratorContext<Class, Target> = ClassFieldDecoratorContext<Class, Target> | ClassAccessorDecoratorContext<Class, Target>;
