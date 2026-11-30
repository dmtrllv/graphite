import React, { createContext, useContext, useRef } from "react";
import { Window, type WindowBounds } from "./window";
import { useObservable } from "@graphite/reactive";
import { useApp } from "../app";
import { clamp, cn, stopPropagation } from "@graphite/utils";
import { Lock } from "../ui/icons/lock";

type ResizeDirection = (typeof DIRECTIONS)[number];

const DIRECTIONS = ["n", "s", "e", "w", "ne", "nw", "se", "sw"] as const;

export type FloatingWindowProps = {
	floatingWindow: Window;
	onWindowDrag: (window: Window, event: React.PointerEvent) => void;
};

type ResizeRef = {
	direction: ResizeDirection;
	startX: number;
	startY: number;
	bounds: WindowBounds;
} | null;

export const FloatingWindowView = ({ floatingWindow: window, onWindowDrag }: FloatingWindowProps) => {
	const app = useApp();

	const manager = app.windowManager;

	const resizeRef = useRef<ResizeRef>(null);

	const onResizeStart = (direction: ResizeDirection, e: React.PointerEvent<HTMLDivElement>) => {
		e.preventDefault();
		e.stopPropagation();
		e.currentTarget.setPointerCapture(e.pointerId);

		resizeRef.current = {
			direction,
			startX: e.clientX,
			startY: e.clientY,
			bounds: { ...window.bounds }
		};
	};
	const onResizeMove = (e: React.PointerEvent<HTMLDivElement>) => {
		const resize = resizeRef.current;

		if (!resize)
			return;

		const rect = e.currentTarget.parentElement!.parentElement!.getBoundingClientRect();

		const { direction, bounds } = resize;

		const deltaX = e.clientX - resize.startX;
		const deltaY = e.clientY - resize.startY;

		const parentWidth = rect.width;
		const parentHeight = rect.height;

		let { x, y, width, height } = bounds;

		if (direction.includes("e")) {
			const maxWidth = Math.min(bounds.maxWidth, parentWidth - bounds.x);
			width = clamp(bounds.width + deltaX, bounds.minWidth, maxWidth);
		}

		if (direction.includes("s")) {
			const maxHeight = Math.min(bounds.maxHeight, parentHeight - bounds.y);
			height = clamp(bounds.height + deltaY, bounds.minHeight, maxHeight);
		}

		if (direction.includes("w")) {
			const right = bounds.x + bounds.width;
			const maxWidth = Math.min(bounds.maxWidth, right);
			width = clamp(bounds.width - deltaX, bounds.minWidth, maxWidth);
			x = right - width;
		}

		if (direction.includes("n")) {
			const bottom = bounds.y + bounds.height;
			const maxHeight = Math.min(bounds.maxHeight, bottom);
			height = clamp(bounds.height - deltaY, bounds.minHeight, maxHeight);
			y = bottom - height;
		}

		window.bounds = { x, y, width, height };
	};

	const onResizeEnd = () => resizeRef.current = null;
	const onPointerDownCapture = () => manager.activateWindow(window);

	const { bounds, title, canClose, locked } = useObservable(window);

	const style = {
		left: bounds.x,
		top: bounds.y,
		width: bounds.width,
		height: bounds.height
	};

	const toggleLock = () => window.locked = !locked;


	return (
		<WindowContext.Provider value={window}>
			<div className={cn("window", { active: window.isActive })} style={style} onPointerDownCapture={onPointerDownCapture}>
				<div className="titlebar" onPointerDown={event => onWindowDrag(window, event)}>
					<span>{title}</span>
					<div className="buttons">
						{window.canLock && <div className={cn("lock", { locked })} onPointerDown={stopPropagation} onClick={toggleLock}><Lock /></div>}
						{canClose && <div className="close" onPointerDown={stopPropagation} onClick={() => window.close()} />}
					</div>
				</div>
				<div className="content">
					<Window.Content window={window} />
				</div>
				{DIRECTIONS.map(direction => (
					<div key={direction} className={`resize-handle resize-${direction}`} onPointerDown={event => onResizeStart(direction, event)} onPointerMove={onResizeMove} onPointerUp={onResizeEnd} onPointerCancel={onResizeEnd} />
				))}
			</div>
		</WindowContext.Provider>
	);
};

export const WindowContext = createContext<null | Window<any>>(null);

export const useWindow = () => useContext(WindowContext);
