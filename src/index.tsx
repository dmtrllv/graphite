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

const velocity = Component.create(Vec2);

const system = System.create(query({ transform, velocity }), (entities) => {
	//console.log(entities)
	for (const entity of entities) {
		console.log(entity.transform.position.x);
		//entity.transform.position.x += 1;
	}
});

const app = Ecs.create();

const entity = app.entity();
entity.addComponent(transform, { position: { x: 0, y: 0, }, rotation: 0, scale: { x: 0, y: 0 } });

app.register(system);
entity.addComponent(velocity, { x: 0, y: 0 });

app.runSystem(system);