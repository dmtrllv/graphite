import { CanvasRenderSurface, Renderer } from "@graphite/renderer";
import { Window } from "../layout";
import { useEffect, useRef } from "react";
import { observable, useObservable } from "@graphite/reactive";
import type { Project } from "../project";
import { EditorSubsystem } from "../editor-subsystem";
import { assert } from "@graphite/utils";
import { toRadians, Vec2, Vec3 } from "@graphite/math";

@observable
export class SceneViewportWindow extends Window<SceneViewportWindowProps> {
	public override accessor title: string = "Scene View";

	protected override render({ project }: SceneViewportWindowProps) {
		const canvasRef = useRef<HTMLCanvasElement>(null);

		const renderer = project.engine.getSubsystem(Renderer);
		const editor = useObservable(assert.notNull(project.engine.getSubsystem(EditorSubsystem)));

		useEffect(() => {
			const canvas = canvasRef.current;
			if (!canvas || !renderer)
				return;

			const getCanvasSize = () => new Vec2(
				Math.max(1, Math.floor(canvas.clientWidth * devicePixelRatio)),
				Math.max(1, Math.floor(canvas.clientHeight * devicePixelRatio))
			);
			const camera = renderer.createCamera();
			camera.position = new Vec3(0, 0, 10);
			const surface = new CanvasRenderSurface(canvas);
			const view = renderer.createView(surface, camera);

			const resize = () => {
				const size = getCanvasSize();
				canvas.width = size.x;
				canvas.height = size.y;
				view.resize(size);
				camera.aspect = size.x / size.y;
			}

			resize();

			const observer = new ResizeObserver(() => {
				resize();
			});

			observer.observe(canvas);

			return () => {
				observer.disconnect();
				renderer.destroyView(view);
			};
		}, []);

		if (!renderer) {
			return (
				<div>
					<h1>Missing renderer subsystem!</h1>
				</div>
			);
		}

		return (
			<>
				<canvas ref={canvasRef} style={{ width: "100%", height: "100%" }} />
				<div style={{ position: "absolute", right: 15, top: 15, }}>
					<div>FPS: {editor.fps}</div>
					<div>TPS: {editor.tps}</div>
				</div>
			</>
		);
	}
}

type SceneViewportWindowProps = {
	project: Project
};
