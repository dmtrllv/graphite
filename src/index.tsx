import { App } from "./app";

App.run(document.getElementById("root")!);

import { Ecs, Component, f32, query, struct, System } from "./ecs";

const Vec2 = struct({
	x: f32,
	y: f32,
});

const transform = Component.create({
	position: Vec2,
	scale: Vec2,
	rotation: f32,
});

const system = System.create(query({ transform }), (entities) => {
	for (const entity of entities) {
		entity.transform.position.x += 1;
	}
});

Ecs.create().register(system).run();