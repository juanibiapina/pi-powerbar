import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import fs, { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { mock } from "node:test";
import createExtension from "../src/powerbar/index.ts";

function createPi() {
	const listeners = new Map();
	const pi = {
		events: {
			on() {},
			emit() {},
		},
		on(event, handler) {
			listeners.set(event, [...(listeners.get(event) ?? []), handler]);
		},
	};
	const fire = async (event, payload, ctx) => {
		for (const handler of listeners.get(event) ?? []) await handler(payload, ctx);
	};
	return { pi, fire };
}

function writePlacement(dir, placement) {
	writeFileSync(join(dir, "settings-extensions.json"), JSON.stringify({ powerbar: { placement } }));
}

async function waitFor(condition, timeoutMs) {
	const deadline = Date.now() + timeoutMs;
	while (!condition()) {
		if (Date.now() > deadline) return false;
		await new Promise((resolve) => setTimeout(resolve, 50));
	}
	return true;
}

// Sandboxes without file-event access (such as a macOS box without FSEvents) let fs.watch
// return a watcher that later emits EMFILE. That error must not crash pi, and settings
// changes must still be picked up.
test("falls back to polling when the settings watcher emits an error", async () => {
	const agentDir = mkdtempSync(join(tmpdir(), "powerbar-watch-agent-"));
	const projectDir = mkdtempSync(join(tmpdir(), "powerbar-watch-project-"));
	const previousAgentDir = process.env.PI_CODING_AGENT_DIR;
	process.env.PI_CODING_AGENT_DIR = agentDir;
	writePlacement(agentDir, "belowEditor");

	const failingWatchers = [];
	mock.method(fs, "watch", () => {
		const watcher = new EventEmitter();
		watcher.close = () => {};
		failingWatchers.push(watcher);
		return watcher;
	});
	syncBuiltinESMExports();

	const placements = [];
	const ctx = {
		cwd: projectDir,
		hasUI: true,
		ui: {
			setWidget(_name, _factory, options) {
				placements.push(options?.placement);
			},
			setFooter() {},
		},
	};
	const { pi, fire } = createPi();
	createExtension(pi);

	try {
		await fire("session_start", {}, ctx);
		mock.restoreAll();
		syncBuiltinESMExports();

		assert.deepEqual(placements, ["belowEditor"]);
		assert.equal(failingWatchers.length, 2);

		const emfile = Object.assign(new Error("EMFILE: too many open files, watch"), { code: "EMFILE", errno: -24 });
		for (const watcher of failingWatchers) {
			assert.doesNotThrow(() => watcher.emit("error", emfile));
		}

		writePlacement(agentDir, "aboveEditor");
		const reloaded = await waitFor(() => placements.includes("aboveEditor"), 5000);
		assert.ok(reloaded, `settings change was not picked up; placements: ${JSON.stringify(placements)}`);
	} finally {
		await fire("session_shutdown", {}, ctx);
		mock.restoreAll();
		syncBuiltinESMExports();
		process.env.PI_CODING_AGENT_DIR = previousAgentDir;
		rmSync(agentDir, { recursive: true, force: true });
		rmSync(projectDir, { recursive: true, force: true });
	}
});
