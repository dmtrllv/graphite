import { Subsystem } from "@graphite/core";
import { App } from "./app";

import { Engine } from "@graphite/engine";
import { Renderer, RendererConfig } from "@graphite/renderer";

App.run(document.getElementById("root")!);

const engine = new Engine();

const rendererConfig = RendererConfig.create({});

const renderer = new Renderer(rendererConfig);

engine.subsystems.register(renderer);

console.log(Subsystem.getAll());