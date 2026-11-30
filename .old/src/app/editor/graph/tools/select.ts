import { Tool } from "./tool";

@Tool.register("select", { shortcut: ["Alt", "t"] })
export class SelectTool extends Tool {
	
}