import { App } from "./app";

App.run(document.getElementById("root")!);



import { Engine } from "@graphite/engine";
import { Renderer } from "@graphite/renderer";

const engine = new Engine();

engine.register(Renderer, {
	vsync: false,
});

await engine.initialize();

await engine.start();
