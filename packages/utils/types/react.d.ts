import React from "react";
import type { JSX } from "react/jsx-runtime";
export declare const mapChildren: MapChildrenFn;
interface MapChildrenFn {
    <K extends string | number, V>(map: Map<K, V>, mapper: (value: V, key: K, index: number) => (JSX.Element | null)): (JSX.Element | null)[];
    <V>(set: Set<V>, mapper: (value: V, index: number) => (JSX.Element | null)): (JSX.Element | null)[];
    <V>(arr: Array<V>, mapper: (value: V, index: number) => (JSX.Element | null)): (JSX.Element | null)[];
    <T extends object>(object: T, mapper: <K extends keyof T>(value: T[K], key: K, index: number) => (JSX.Element | null)): (JSX.Element | null)[];
}
export declare const stopPropagation: (e: React.UIEvent) => void;
export declare const stopDefault: (e: React.UIEvent) => void;
export declare const cn: (className: string, props: Record<string, string | number | boolean | undefined | null>, ...additional: (string | null | undefined)[]) => string;
export {};
