import type { Vec3 } from "./vec3";

export class Mat4 {
	public buffer: Mat4Array;

	public constructor(buffer: Float32Array = new Float32Array(16), offset: number = 0) {
		this.buffer = buffer.subarray(offset, offset + 16) as any;
	}

	public setTransform(position: Vec3, rotation: Vec3): Mat4 {
		const [sx, cx] = [Math.sin(rotation.x), Math.cos(rotation.x)];
		const [sy, cy] = [Math.sin(rotation.y), Math.cos(rotation.y)];
		const [sz, cz] = [Math.sin(rotation.z), Math.cos(rotation.z)];

		const m = this.buffer;

		m[0] = cy * cz;
		m[1] = cy * sz;
		m[2] = -sy;
		m[3] = 0;

		m[4] = sx * sy * cz - cx * sz;
		m[5] = sx * sy * sz + cx * cz;
		m[6] = sx * cy;
		m[7] = 0;

		m[8] = cx * sy * cz + sx * sz;
		m[9] = cx * sy * sz - sx * cz;
		m[10] = cx * cy;
		m[11] = 0;

		m[12] = position.x;
		m[13] = position.y;
		m[14] = position.z;
		m[15] = 1;

		return this;
	}

	public setPerspective(fov: number, aspect: number, zNear: number, zFar: number): Mat4 {
		const f = 1 / Math.tan(fov / 2);
		const m = this.buffer;

		m[0] = f / aspect;
		m[1] = 0;
		m[2] = 0;
		m[3] = 0;

		m[4] = 0;
		m[5] = f;
		m[6] = 0;
		m[7] = 0;

		m[8] = 0;
		m[9] = 0;
		m[10] = zFar / (zNear - zFar);
		m[11] = -1;

		m[12] = 0;
		m[13] = 0;
		m[14] = (zNear * zFar) / (zNear - zFar);
		m[15] = 0;

		return this;
	}

	public multiplyInto(a: Mat4, b: Mat4) {
		const out = this.buffer;
		const av = a.buffer;
		const bv = b.buffer;

		const a00 = av[0], a01 = av[1], a02 = av[2], a03 = av[3];
		const a10 = av[4], a11 = av[5], a12 = av[6], a13 = av[7];
		const a20 = av[8], a21 = av[9], a22 = av[10], a23 = av[11];
		const a30 = av[12], a31 = av[13], a32 = av[14], a33 = av[15];

		const b00 = bv[0], b01 = bv[1], b02 = bv[2], b03 = bv[3];
		const b10 = bv[4], b11 = bv[5], b12 = bv[6], b13 = bv[7];
		const b20 = bv[8], b21 = bv[9], b22 = bv[10], b23 = bv[11];
		const b30 = bv[12], b31 = bv[13], b32 = bv[14], b33 = bv[15];

		out[0] = a00 * b00 + a10 * b01 + a20 * b02 + a30 * b03;
		out[1] = a01 * b00 + a11 * b01 + a21 * b02 + a31 * b03;
		out[2] = a02 * b00 + a12 * b01 + a22 * b02 + a32 * b03;
		out[3] = a03 * b00 + a13 * b01 + a23 * b02 + a33 * b03;

		out[4] = a00 * b10 + a10 * b11 + a20 * b12 + a30 * b13;
		out[5] = a01 * b10 + a11 * b11 + a21 * b12 + a31 * b13;
		out[6] = a02 * b10 + a12 * b11 + a22 * b12 + a32 * b13;
		out[7] = a03 * b10 + a13 * b11 + a23 * b12 + a33 * b13;

		out[8] = a00 * b20 + a10 * b21 + a20 * b22 + a30 * b23;
		out[9] = a01 * b20 + a11 * b21 + a21 * b22 + a31 * b23;
		out[10] = a02 * b20 + a12 * b21 + a22 * b22 + a32 * b23;
		out[11] = a03 * b20 + a13 * b21 + a23 * b22 + a33 * b23;

		out[12] = a00 * b30 + a10 * b31 + a20 * b32 + a30 * b33;
		out[13] = a01 * b30 + a11 * b31 + a21 * b32 + a31 * b33;
		out[14] = a02 * b30 + a12 * b31 + a22 * b32 + a32 * b33;
		out[15] = a03 * b30 + a13 * b31 + a23 * b32 + a33 * b33;

		return this;
	}

	public invert(): Mat4 {
		const a = this.buffer;

		const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
		const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
		const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
		const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];

		const b00 = a00 * a11 - a01 * a10;
		const b01 = a00 * a12 - a02 * a10;
		const b02 = a00 * a13 - a03 * a10;
		const b03 = a01 * a12 - a02 * a11;
		const b04 = a01 * a13 - a03 * a11;
		const b05 = a02 * a13 - a03 * a12;
		const b06 = a20 * a31 - a21 * a30;
		const b07 = a20 * a32 - a22 * a30;
		const b08 = a20 * a33 - a23 * a30;
		const b09 = a21 * a32 - a22 * a31;
		const b10 = a21 * a33 - a23 * a31;
		const b11 = a22 * a33 - a23 * a32;

		const det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;

		if (Math.abs(det) < 1e-8)
			throw new Error("Cannot invert a singular matrix!");

		const invDet = 1 / det;

		a[0] = (a11 * b11 - a12 * b10 + a13 * b09) * invDet;
		a[1] = (a02 * b10 - a01 * b11 - a03 * b09) * invDet;
		a[2] = (a31 * b05 - a32 * b04 + a33 * b03) * invDet;
		a[3] = (a22 * b04 - a21 * b05 - a23 * b03) * invDet;

		a[4] = (a12 * b08 - a10 * b11 - a13 * b07) * invDet;
		a[5] = (a00 * b11 - a02 * b08 + a03 * b07) * invDet;
		a[6] = (a32 * b02 - a30 * b05 - a33 * b01) * invDet;
		a[7] = (a20 * b05 - a22 * b02 + a23 * b01) * invDet;

		a[8] = (a10 * b10 - a11 * b08 + a13 * b06) * invDet;
		a[9] = (a01 * b08 - a00 * b10 - a03 * b06) * invDet;
		a[10] = (a30 * b04 - a31 * b02 + a33 * b00) * invDet;
		a[11] = (a21 * b02 - a20 * b04 - a23 * b00) * invDet;

		a[12] = (a11 * b07 - a10 * b09 - a12 * b06) * invDet;
		a[13] = (a00 * b09 - a01 * b07 + a02 * b06) * invDet;
		a[14] = (a31 * b01 - a30 * b03 - a32 * b00) * invDet;
		a[15] = (a20 * b03 - a21 * b01 + a22 * b00) * invDet;

		return this;
	}
}

type Mat4Array = [number, number, number, number, number, number, number, number, number, number, number, number, number, number, number, number];