import React, { useMemo } from "react";
import { Window } from "./window";
import { LayoutPanel, } from "./layout";
import { useObservable } from "@graphite/reactive";
import { WindowContext } from "./window-view";
import { useApp } from "../app";
import type { DockPosition, WindowManager } from "./window-manager";
import { cn, mapChildren } from "@graphite/utils";
import { Lock } from "../ui/icons/lock";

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

	const activeTab = panel.tabs[panel.activeTab];

	const className = useMemo(() => `panel${dropPosition ? ` drop-target drop-${dropPosition}` : ""}`, [dropPosition]);
	const style = useMemo(() => ({ flex: `${panel.size} 1 0px` }), [panel.size]);

	const onPointerDownCapture = () => activeTab && manager.activateWindow(activeTab);

	return (
		<div className={className} data-panel-id={panel.id} style={style} onPointerDownCapture={onPointerDownCapture}>
			<div className="tab-titles">
				{mapChildren(panel.tabs, (tab, index) => <TabTitle tab={tab} active={index === panel.activeTab} onWindowDrag={onWindowDrag} manager={manager} />)}
				<div className="tab-title-space" data-dock-center />
			</div>
			<div className="tabs">
				{mapChildren(panel.tabs, tab => (
					<div className={cn("tab", { active: tab === activeTab })}>
						<WindowContext.Provider value={tab}>
							<Window.Content window={tab} />
						</WindowContext.Provider>
					</div>
				))}
			</div>
		</div>
	);
};

const TabTitle = ({ tab, active, manager, onWindowDrag }: { tab: Window<any>, active: boolean, manager: WindowManager, onWindowDrag: (window: Window, event: React.PointerEvent) => void }) => {
	useObservable(tab);

	return (
		<div key={tab.id} className={cn("title", { active })} onClick={() => manager.activateWindow(tab)} onPointerDown={event => onWindowDrag(tab, event)}>
			<span>{tab.title}</span>
			<div className="buttons">
				{tab.canLock && (
					<div className={cn("btn lock", { locked: tab.locked })} onPointerDown={event => event.stopPropagation()} onClick={() => tab.locked = !tab.locked}>
						<Lock />
					</div>
				)}
				{tab.canClose && (
					<div className="btn close" onPointerDown={event => event.stopPropagation()} onClick={() => manager.close(tab)}>
						<span>&times;</span>
					</div>
				)}
			</div>
		</div>
	);
}