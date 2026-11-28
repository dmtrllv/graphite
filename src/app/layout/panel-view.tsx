import React, { useMemo } from "react";
import { type Window } from "./window";
import { LayoutPanel, } from "./layout";
import { useObservable } from "@reactive";
import { WindowContext } from "./window-view";
import { useApp } from "../app";
import type { DockPosition } from "./window-manager";

import "./styles/panel.scss";

type PanelViewProps = {
	panel: LayoutPanel;
	dropPosition: DockPosition | null;
	onWindowDrag: (window: Window, event: React.PointerEvent) => void;
};

export const PanelView = ({ panel, onWindowDrag, dropPosition }: PanelViewProps) => {
	const app = useApp();
	const manager = app.windowManager;

	useObservable(panel);

	const activeWindow = panel.tabs[panel.activeTab];
	const Component = activeWindow ? activeWindow.component : undefined;

	const className = useMemo(() => `panel${dropPosition ? ` drop-target drop-${dropPosition}` : ""}`, [dropPosition]);
	const style = useMemo(() => ({ flex: `${panel.size} 1 0px` }), [panel.size]);

	const onPointerEnter = () => activeWindow && manager.activateWindow(activeWindow);
	const onPointerDownCapture = () => activeWindow && manager.activateWindow(activeWindow);

	return (
		<div className={className} data-panel-id={panel.id} style={style} onPointerEnter={onPointerEnter} onPointerDownCapture={onPointerDownCapture}>
			<div className="tab-titles">
				{panel.tabs.map((tab, index) => {
					const className = `title${panel.activeTab === index ? " active" : ""}`;

					return (
						<div key={tab.id} className={className} onClick={() => manager.activateWindow(tab)} onPointerDown={event => onWindowDrag(tab, event)}>
							<span>{tab.title}</span>
							<button className="window-close" onPointerDown={event => event.stopPropagation()} onClick={() => manager.close(tab)}>
								&times;
							</button>
						</div>
					);
				})}
				<div className="tab-title-space" data-dock-center />
			</div>
			<div className="tabs">
				{activeWindow && Component && (
					<div className="tab active">
						<WindowContext.Provider value={activeWindow}>
							<Component app={app} window={activeWindow} {...activeWindow.props} />
						</WindowContext.Provider>
					</div>
				)}
			</div>
		</div>
	);
};
