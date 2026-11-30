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
	entities.forEach(e => {
		e.transform.position.x += 1;
	});
});

const app = Ecs.create();

app.register(system);

const benchmark = (iters: number, warm: number, callback: Function) => {
	for (let i = 0; i < warm; i++)
		callback();

	const start = performance.now();

	for (let i = 0; i < iters; i++)
		callback();

	const elapsed = performance.now() - start;

	return elapsed * 1000 / iters;
}


const ITEM_COUNT = 1_000_000;

for (let i = 0; i < ITEM_COUNT; i++) {
	const entity = app.entity();
	entity.addComponent(transform, { position: { x: 0, y: 0, }, rotation: 0, scale: { x: 0, y: 0 } });
	entity.addComponent(velocity, { x: 0, y: 0 });
}

const duration = benchmark(100, 10, () => {
	app.runSystem(system);
})

console.log(`${duration.toFixed(2)} µs per iteration`);