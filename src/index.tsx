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

const TIMINGS: Set<number> = new Set()
const ITEM_COUNT = 1_000_000;
const ITER_COUNT = 3;

const system = System.create(query({ transform, velocity }), (entities) => {
	const start = performance.now();
	entities.forEach(e => {
		e.transform.position.x += 1;
	});
	const end = performance.now();
	TIMINGS.add(end - start);
});

const app = Ecs.create();

for (let i = 0; i < ITEM_COUNT; i++) {
	const entity = app.entity();
	entity.addComponent(transform, { position: { x: 0, y: 0, }, rotation: 0, scale: { x: 0, y: 0 } });
	entity.addComponent(velocity, { x: 0, y: 0 });
}

app.register(system);

for (let i = 0; i < ITER_COUNT; i++) {
	app.runSystem(system);
}

console.log(...TIMINGS);