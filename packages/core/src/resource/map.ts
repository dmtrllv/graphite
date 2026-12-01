import { ResourceManager, type ResourceManagerType } from "./manager";

export interface ResourceManagerMap {
	get<T extends ResourceManager>(type: ResourceManagerType<T>): T;
};