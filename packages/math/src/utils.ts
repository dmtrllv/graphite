export const wrap = (value: number, length: number): number => ((value % length) + length) % length;

export const clamp = (value: number, min: number = 0, max: number = 1): number => Math.max(Math.min(value, max), min);

export const toRadians = (degrees: number) => degrees * Math.PI / 180;

export const toDegrees = (radians: number) => radians * 180 / Math.PI;