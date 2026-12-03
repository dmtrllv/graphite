import { CanvasRenderSurface } from "@graphite/renderer";
import { Window } from "../layout";
import { useEffect, useRef } from "react";
import { observable, useObservable } from "@graphite/reactive";
import { SceneViewport, Project } from "@graphite/editor";
//import { EditorSubsystem } from "../editor-subsystem";
//import { Vec3 } from "@graphite/math";
//import { Time } from "@graphite/engine";

@observable
export class SceneViewportWindow extends Window<SceneViewportWindowProps> {
	public override accessor title: string = "Scene View";

	protected override render({ viewport }: SceneViewportWindowProps) {
		const canvasRef = useRef<HTMLCanvasElement>(null);

		useObservable(this.props.viewport);

		useEffect(() => {
			const canvas = canvasRef.current;
			if (!canvas)
				return;

			const resize = () => {
				const width = Math.max(1, Math.floor(canvas.clientWidth * devicePixelRatio));
				const height = Math.max(1, Math.floor(canvas.clientHeight * devicePixelRatio));
				viewport.camera.aspect = width / height;
			};

			resize();

			const observer = new ResizeObserver(resize);
			observer.observe(canvas);

			viewport.connectRenderer(canvas);
			return () => {
				viewport.disconnectRenderer();
				observer.disconnect();
			};
		}, []);

		return (
			<>
				<canvas ref={canvasRef} style={{ width: "100%", height: "100%" }} />
				<div style={{ position: "absolute", right: 15, top: 15, }}>
					<div>FPS: {viewport.fps}</div>
					<div>TPS: {viewport.tps}</div>
				</div>
			</>
		);
	}
}

type SceneViewportWindowProps = {
	viewport: SceneViewport
};
