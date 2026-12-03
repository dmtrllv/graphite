import { Mat4, Vec3 } from "@graphite/math";

export class Camera {
	private readonly _buffer = new Float32Array(3 * 16);
	private readonly _viewMatrix = new Mat4(this._buffer, 0);
	private readonly _projectionMatrix = new Mat4(this._buffer, 16);
	private readonly _viewProjectionMatrix = new Mat4(this._buffer, 32);

	private _position = new Vec3();
	private _rotation = new Vec3();

	private _fov: number;
	private _aspect: number;
	private _zNear: number;
	private _zFar: number;

	private _viewDirty = true;
	private _projectionDirty = true;

	public get buffer(): Readonly<Float32Array> {
		return this._buffer;
	}

	public set position(position: Vec3) {
		this._position = position;
		this._viewDirty = true;
	}

	public get rotation() {
		return this._rotation;
	}

	public set rotation(rotation: Vec3) {
		this._rotation = rotation;
		this._viewDirty = true;
	}

	public set fov(value: number) {
		this._fov = value;
		this._projectionDirty = true;
	}

	public set aspect(value: number) {
		this._aspect = value;
		this._projectionDirty = true;
	}

	public set zNear(value: number) {
		this._zNear = value;
		this._projectionDirty = true;
	}

	public set zFar(value: number) {
		this._zFar = value;
		this._projectionDirty = true;
	}

	public constructor({ fov = Math.PI / 3, aspect = 1, zNear = 0.1, zFar = 10000, position = new Vec3, rotation = new Vec3 }: CameraProps = {}) {
		this._fov = fov;
		this._aspect = aspect;
		this._zNear = zNear;
		this._zFar = zFar;

		this._position = position;
		this._rotation = rotation;

		this.updateView();
		this.updateProjection();
		this.updateProjectionView();
	}

	public update(): boolean {
		const dirty = this._viewDirty || this._projectionDirty;

		if (this._viewDirty)
			this.updateView();

		if (this._projectionDirty)
			this.updateProjection();

		if (dirty)
			this.updateProjectionView();

		return dirty;
	}

	private updateView() {
		this._viewMatrix.setTransform(this._position, this._rotation).invert();
		this._viewDirty = false;
	}

	private updateProjection() {
		this._projectionMatrix.setPerspective(this._fov, this._aspect, this._zNear, this._zFar);
		this._projectionDirty = false;
	}

	private updateProjectionView() {
		this._viewProjectionMatrix.multiplyInto(this._projectionMatrix, this._viewMatrix);
	}
}

export type CameraProps = {
	position?: Vec3;
	rotation?: Vec3;
	fov?: number;
	aspect?: number;
	zNear?: number;
	zFar?: number;
};

export class CameraUBO {
	public readonly camera: Camera;
	public readonly buffer: GPUBuffer;
	public readonly bindGroup: GPUBindGroup;

	public constructor(camera: Camera, device: GPUDevice, layout: GPUBindGroupLayout) {
		this.camera = camera;
		this.buffer = device.createBuffer({
			size: camera.buffer.byteLength,
			usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
		});
		this.bindGroup = device.createBindGroup({
			layout,
			entries: [{
				binding: 0,
				resource: {
					buffer: this.buffer
				}
			}]
		});
	}

	public update(device: GPUDevice) {
		if (this.camera.update())
			device.queue.writeBuffer(this.buffer, 0, this.camera.buffer);
	}
}