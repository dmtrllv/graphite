import { app, BrowserWindow } from "electron";
import { watch } from "node:fs";

// todo: create ui setting options for these
app.commandLine.appendSwitch("force_high_performance_gpu");
app.commandLine.appendSwitch("enable-unsafe-webgpu");

app.whenReady().then(async () => {
	const win = new BrowserWindow({
		name: "graphite-main-window",
		width: 800,
		height: 600,
		windowStatePersistence: {
			bounds: true,
			displayMode: true
		},
		webPreferences: {
			contextIsolation: true,
			nodeIntegration: false,
			sandbox: true
		}
	});

	win.setMenu(null);

	win.loadFile("dist/app/index.html");

	let timeout: any = null;

	watch("dist/app", { recursive: true }, () => {
		if (timeout)
			clearTimeout(timeout);
		timeout = setTimeout(() => win.reload(), 50);
	});

	win.webContents.openDevTools();

	const info = await app.getGPUInfo("complete");
	console.dir(info, { depth: null });
});