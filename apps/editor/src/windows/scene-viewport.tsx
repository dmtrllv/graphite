import { CanvasRenderSurface, Renderer } from "@graphite/renderer";
import { Window } from "../layout";
import { useEffect, useRef } from "react";
import { observable, useObservable } from "@graphite/reactive";
import type { Project } from "../project";
import { EditorSubsystem } from "../editor-subsystem";
import { Vec3 } from "@graphite/math";

@observable
export class SceneViewportWindow extends Window<SceneViewportWindowProps> {
	public override accessor title: string = "Scene View";

	public readonly renderer = this.props.project.engine.getSubsystem(Renderer);
	public readonly editor = this.props.project.engine.getSubsystem(EditorSubsystem);

	public readonly camera = this.renderer.createCamera({ position: new Vec3(0, 0, 10) });

	protected override render() {
		const canvasRef = useRef<HTMLCanvasElement>(null);

		useObservable(this.editor);

		useEffect(() => {
			const canvas = canvasRef.current;
			if (!canvas)
				return;

			const interval = setInterval(() => {
				const r = this.camera.rotation;
				r.z += 0.001;
				this.camera.rotation = r;
			}, 1000 / 60);

			const surface = new CanvasRenderSurface(canvas);
			const view = this.renderer.createView(surface, this.camera);

			const resize = () => {
				const width = Math.max(1, Math.floor(canvas.clientWidth * devicePixelRatio));
				const height = Math.max(1, Math.floor(canvas.clientHeight * devicePixelRatio));
				this.camera.aspect = width / height;
			};

			resize();

			const observer = new ResizeObserver(resize);
			observer.observe(canvas);

			return () => {
				clearInterval(interval);
				observer.disconnect();
				this.renderer.destroyView(view);
			};
		}, []);

		return (
			<>
				<canvas ref={canvasRef} style={{ width: "100%", height: "100%" }} />
				<div style={{ position: "absolute", right: 15, top: 15, }}>
					<div>FPS: {this.editor.fps}</div>
					<div>TPS: {this.editor.tps}</div>
				</div>
			</>
		);
	}
}

type SceneViewportWindowProps = {
	project: Project
};
