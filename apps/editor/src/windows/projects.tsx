import { useState } from "react";
import { computed, observable, useObservable } from "@graphite/reactive";
import { cn, mapChildren } from "@graphite/utils";
import { Window } from "../layout";
import { TextInput } from "../ui/inputs/text";

import "./styles/projects.scss";

@observable
export class ProjectManagerWindow extends Window<{ openSidebar?: boolean }> {
	@observable
	public override accessor title: string = "Projects";

	public override get canLock(): boolean {
		return false;
	}

	@computed
	public override get canClose(): boolean {
		return this.app.projectManager.activeProject !== null;
	}

	public override accessor isDockable: boolean = false;

	public override render() {
		const projectManager = useObservable(this.app.projectManager, { recursive: true });
		const projects = projectManager.projects;

		const [isSidebarOpen, setSidebarOpen] = useState(this._props.openSidebar);

		const [name, setName] = useState("");

		const create = () => projectManager.create(name, true);

		return (
			<div className="project-manager">
				<div className="body">
					{projects.length === 0 && (
						<>
							<h3>No projects here yet!</h3>
							<button onClick={() => setSidebarOpen(true)}>Create new project</button>
						</>
					)}
					<button onClick={() => setSidebarOpen(true)}>New</button>
					{mapChildren(projects, val => (
						<div className="item" onClick={() => projectManager.open(val.id)}>
							<div className="name">
								{val.name}
							</div>
							<div className="date">
								{val.saved.toString()}
							</div>
							<div onClick={(e) => { e.stopPropagation(); projectManager.delete(val.id); }}>
								delete
							</div>
						</div>
					))}
				</div>
				<div className={cn("overlay", { active: isSidebarOpen })} onClick={() => setSidebarOpen(false)}>
					<div className={"sidebar"} onClick={e => e.stopPropagation()}>
						<TextInput label="Name" value={name} onChange={setName} />
						<button onClick={create}>Create</button>
					</div>
				</div>
			</div>
		);
	}
}

@observable
export class SaveProjectWindow extends Window {
	@observable
	public override accessor title: string = "Save as";

	public override get canLock(): boolean {
		return false;
	}

	public render() {
		const [value, setValue] = useState("");

		const save = () => {
			if (value && this.app.projectManager.saveAs(value))
				window.close();
		}

		return (
			<div>
				<input placeholder="Project name" type="text" value={value} onChange={e => setValue(e.target.value)} />
				<button onClick={save}>Save</button>
				<button onClick={() => window.close()}>Cancel</button>
			</div>
		)
	}
}

