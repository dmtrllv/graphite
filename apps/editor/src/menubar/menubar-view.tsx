import { useRef, useState } from "react";
import { isMenuAction, MenuItem, MenuSeparator, type Menubar, type MenuItemChild } from "./menubar";
import { useObservable } from "@graphite/reactive";
import { useEvent } from "../ui/hooks";
import { getChildrenAtPath, getFirstItem, getLastItem } from "./utils";
import { isActionType } from "../actions";
import { cn } from "@graphite/utils";

import "./menubar.scss";

export const MenuBarView = <T extends any>({ menubar, autoHide }: { menubar: Menubar<T>, autoHide?: boolean }) => {
	useObservable(menubar);

	const rootRef = useRef<HTMLDivElement>(null);
	const [active, setActive] = useState(false);
	const [activeIndex, setActiveIndex] = useState<number | null>(null);
	const [isOpen, setIsOpen] = useState(false);
	const [activePath, setActivePath] = useState<number[]>([]);

	const close = () => {
		setActive(false);
		setActiveIndex(null);
		setIsOpen(false);
		setActivePath([]);
	};

	const execute = (item: MenuItem<T>) => {
		if (item.action) {
			if (isActionType(item.action))
				menubar.actionManager.execute(item.action);
			else if (isMenuAction(item.action))
				item.action(item, menubar);
			close();
		}
	};

	const moveSelection = (direction: number) => {
		if (activeIndex === null)
			return;

		const menu = menubar.items[activeIndex];
		if (!menu)
			return;

		const parentPath = activePath.slice(0, -1);
		const children = getChildrenAtPath(menu, parentPath);
		const currentIndex = activePath.at(-1) ?? (direction > 0 ? -1 : children.length);
		let nextIndex = currentIndex;

		for (let i = 0; i < children.length; i++) {
			nextIndex = (nextIndex + direction + children.length) % children.length;
			if (children[nextIndex] instanceof MenuItem) {
				setActivePath([...parentPath, nextIndex]);
				return;
			}
		}
	};

	const openCurrentMenu = (last = false) => {
		if (activeIndex === null)
			return;

		const menu = menubar.items[activeIndex];
		if (!menu)
			return;

		const index = last ? getLastItem(menu.children) : getFirstItem(menu.children);
		setIsOpen(true);
		setActivePath(index === -1 ? [] : [index]);
	};

	useEvent("keydown", (event: KeyboardEvent) => {
		if (event.key === "Alt") {
			event.preventDefault();
			if (active) {
				close();
			} else {
				setActive(true);
				setActiveIndex(menubar.items.length > 0 ? 0 : null);
				setIsOpen(false);
				setActivePath([]);
			}
			return;
		}

		if (!active)
			return;

		if (event.key === "Tab") {
			close();
			return;
		}

		switch (event.key) {
			case "ArrowRight": {
				event.preventDefault();

				if (isOpen && activeIndex !== null && activePath.length > 0) {
					const menu = menubar.items[activeIndex];
					const item = menu ? getChildrenAtPath(menu, activePath.slice(0, -1))[activePath.at(-1)!] : null;

					if (item instanceof MenuItem && item.children.some(child => child instanceof MenuItem)) {
						const index = getFirstItem(item.children);
						setActivePath([...activePath, index]);
						return;
					}
				}

				if (menubar.items.length > 0) {
					setActiveIndex(index => index === null ? 0 : (index + 1) % menubar.items.length);
					if (isOpen)
						setActivePath([]);
				}
				break;
			}

			case "ArrowLeft": {
				event.preventDefault();

				if (activePath.length > 1) {
					setActivePath(activePath.slice(0, -1));
				} else if (menubar.items.length > 0) {
					setActiveIndex(index => index === null ? 0 : (index - 1 + menubar.items.length) % menubar.items.length);
					if (isOpen)
						setActivePath([]);
				}
				break;
			}

			case "ArrowDown":
				event.preventDefault();
				if (!isOpen)
					openCurrentMenu();
				else
					moveSelection(1);
				break;

			case "ArrowUp":
				event.preventDefault();
				if (!isOpen)
					openCurrentMenu(true);
				else
					moveSelection(-1);
				break;

			case "Enter":
			case " ": {
				event.preventDefault();

				if (!isOpen) {
					openCurrentMenu();
					return;
				}

				if (activeIndex === null)
					return;

				const menu = menubar.items[activeIndex];
				const item = menu ? getChildrenAtPath(menu, activePath.slice(0, -1))[activePath.at(-1)!] : null;

				if (!(item instanceof MenuItem))
					return;

				if (item.children.some(child => child instanceof MenuItem)) {
					const index = getFirstItem(item.children);
					setActivePath([...activePath, index]);
				} else {
					execute(item);
				}
				break;
			}

			case "Escape":
				event.preventDefault();
				if (isOpen) {
					setIsOpen(false);
					setActivePath([]);
				} else {
					close();
				}
				break;
		}
	});

	useEvent("keyup", (e) => {
		if (e.key === "Alt")
			e.preventDefault();
	});

	useEvent("pointerdown", (event: PointerEvent) => {
		if (!rootRef.current?.contains(event.target as Node))
			close();
	});

	const style: React.CSSProperties = {};

	if (!active && autoHide)
		style.marginTop = "-28px";

	return (
		<div ref={rootRef} className={`menu-bar${active ? " active" : ""} ${!active && autoHide ? "hidden" : ""}`} role="menubar" style={style}>
			<div className="icon" />
			{menubar.items.map((item, index) => {
				const onPointerEnter = () => {
					if (active && isOpen) {
						setActiveIndex(index);
						setActivePath([]);
					}
				};
				const onClick = () => {
					if (activeIndex === index && isOpen) {
						setIsOpen(false);
						setActivePath([]);
					} else {
						setActive(true);
						setActiveIndex(index);
						setIsOpen(true);
						setActivePath([]);
					}
				};
				return (
					<div key={item.text} className={`menu-entry${activeIndex === index && active ? " selected" : ""}`} onPointerEnter={onPointerEnter}>
						<button className="menu-entry-button" role="menuitem" aria-haspopup="menu" aria-expanded={activeIndex === index && isOpen} onClick={onClick}>
							{item.text}
						</button>
						{activeIndex === index && isOpen && (
							<div className="menu-dropdown" role="menu">
								{item.children.map((item, i) => <MenuItemView key={i} item={item} parentPath={[]} index={i} activePath={activePath} execute={execute} setActivePath={setActivePath} />)}
							</div>
						)}
					</div>
				)
			})}
		</div>
	);
};

type MenuItemProps<T> = {
	parentPath: number[];
	activePath: number[];
	setActivePath: (path: number[]) => void;
	execute: (item: MenuItem<T>) => void;
	index: number;
	item: MenuItemChild<T>;
};

const MenuItemView = <T extends any>({ index, item, parentPath, activePath, execute, setActivePath }: MenuItemProps<T>) => {
	const path = [...parentPath, index];

	if (item === MenuSeparator)
		return <div key={`separator-${index}`} className="menu-separator" role="separator" />;

	if (!(item instanceof MenuItem))
		return null;

	useObservable(item);

	const selected = activePath.length >= path.length && path.every((value, i) => activePath[i] === value);
	const hasChildren = item.children.some(item => item instanceof MenuItem);

	const onPointerEnter = (e: React.PointerEvent) => {
		e.stopPropagation();
		setActivePath(path);
	};

	const onClick = () => {
		if (hasChildren)
			setActivePath(path);
		else if(!item.disabled)
			execute(item);
	};

	return (
		<div key={item.text} className={cn("menu-item", { selected, disabled: item.disabled })}>
			<button className="menu-item-button" onPointerEnter={onPointerEnter} onClick={onClick}>
				<span className="text">{item.text}</span>
				<span className="shortcut">{item.shortcut}</span>
				{hasChildren && <span className="menu-submenu-indicator">&rsaquo;</span>}
			</button>
			{selected && hasChildren && (
				<div className="menu-submenu" role="menu">
					{item.children.map((item, i) => <MenuItemView key={i} item={item} parentPath={path} index={i} activePath={activePath} execute={execute} setActivePath={setActivePath} />)}
				</div>
			)}
		</div>
	);
};