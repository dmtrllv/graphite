import { isAlpha, isAlphaNumeric } from "@graphite/utils";

const WHITESPACES = ['\n', '\r', '\t', ' '];

export class SourceIter {
	public readonly source: string;
	private _nextPtr: number = 0;

	private get isNextWhitespaceOrComment(): boolean {
		return WHITESPACES.includes(this.source[this._nextPtr] || "");
	}

	public constructor(source: string) {
		this.source = source;
	}

	private skipWhitespaceAndComments() {
		let c;
		while (c = this.source[this._nextPtr]) {
			if (WHITESPACES.includes(c)) {
				this._nextPtr++;
			} else if (c === '/' && this.source[this._nextPtr + 1] === '/') {
				this._nextPtr += 2;
				while (c = this.source[this._nextPtr]) {
					if (c === '\n')
						break;
					else
						this._nextPtr++;
				}
				this._nextPtr++;
			} else {
				break;
			}
		}
	}

	public get ended() {
		this.skipWhitespaceAndComments();
		return this._nextPtr >= this.source.length;
	}

	public next(): string | undefined {
		this.skipWhitespaceAndComments();
		return this.source[this._nextPtr++];
	}

	public peek(): string | undefined {
		this.skipWhitespaceAndComments();
		return this.source[this._nextPtr];
	}

	public nextIf(str: string) {
		this.skipWhitespaceAndComments();
		if (this.source.substring(this._nextPtr, this._nextPtr + str.length) === str) {
			this._nextPtr += str.length;
			return true;
		}
		return false;
	}

	public collectWhile(predicate: (c: any) => boolean, stopOnWhitespaceOrComment: boolean = false) {
		this.skipWhitespaceAndComments();
		let start = this._nextPtr;
		let c;

		if (stopOnWhitespaceOrComment && this.isNextWhitespaceOrComment)
			return "";

		while (c = this.peek()) {
			if (!predicate(c))
				break;
			this.next();
			if (stopOnWhitespaceOrComment && this.isNextWhitespaceOrComment)
				break;
		}
		return this.source.substring(start, this._nextPtr);
	}

	public skipWhile(predicate: (c: any) => boolean) {
		this.skipWhitespaceAndComments();
		let c;
		while (c = this.peek()) {
			if (!predicate(c))
				break;
			this.next();
		}
	}

	public expect(str: string) {
		this.skipWhitespaceAndComments();
		if (!this.nextIf(str))
			throw new Error(`Expected ${str} but got ${this.source.substring(this._nextPtr, this._nextPtr + str.length + 5)}...!`);
	}

	public parseIdent() {
		this.skipWhitespaceAndComments();
		let start = this._nextPtr;
		let c = this.source[this._nextPtr];
		if (c === undefined || (c !== '_' && !isAlpha(c)))
			return "";
		this._nextPtr++;
		while (c = this.source[this._nextPtr]) {
			if (c === '_' || isAlphaNumeric(c))
				this._nextPtr++;
			else
				break;
		}
		return this.source.substring(start, this._nextPtr);
	}
}