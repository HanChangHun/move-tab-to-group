'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { compileFunction } = require('node:vm');

const source = readFileSync(require.resolve('../main.js'), 'utf8');
const manifest = require('../manifest.json');

// Keep the rendered text, independent of the notice's markup.
function element() {
	const children = [];
	return {
		append(...nodes) { children.push(...nodes); },
		appendChild(node) { children.push(node); return node; },
		set textContent(text) { children.splice(0, children.length, text); },
		get textContent() { return children.map(child => child.textContent ?? child).join(''); },
	};
}

function vault(data = null, writable = true) {
	const notices = [];
	class Notice {
		constructor(message, duration) {
			notices.push({ text: message.textContent ?? message, duration });
		}
	}
	class Plugin {
		commands = [];
		addCommand({ id }) { this.commands.push(id); }
		register(fn) { this.cleanup = fn; }
		async loadData() { this.record('read'); return structuredClone(data); }
		async saveData(value) {
			this.record('write');
			if (writable) data = structuredClone(value);
		}
	}
	const document = {
		createDocumentFragment: element,
		createElement: element,
		createTextNode: textContent => ({ textContent }),
	};
	async function load({ enabled = true, version = manifest.version, ready = true, unloadAt } = {}) {
		// Simulate a restart, retaining only the vault's saved data.
		const pluginModule = {};
		compileFunction(source, ['require', 'module', 'document'])(name => {
			assert.equal(name, 'obsidian');
			return { Plugin, Notice };
		}, pluginModule, document);
		const plugin = new pluginModule.exports();
		const pending = [];
		const io = [];
		plugin.record = operation => {
			io.push(operation);
			if (io.length === unloadAt) plugin.cleanup?.();
		};
		plugin.manifest = { ...manifest, version };
		plugin.app = {
			plugins: { enabledPlugins: new Set(enabled ? [manifest.id] : []) },
			workspace: { onLayoutReady(fn) { if (ready) fn(); else pending.push(fn); } },
		};
		const loading = plugin.onload();
		assert.deepEqual(plugin.commands.sort(), ['down', 'left', 'right', 'up']);
		await loading;
		return {
			io,
			ready() { for (const fn of pending.splice(0)) fn(); },
			unload() { plugin.cleanup?.(); },
		};
	}
	return { load, notices, get data() { return data; } };
}

test('first enable stays silent, including on subsequent startups', async () => {
	const { load, notices } = vault();
	await load({ enabled: false });
	await load();
	assert.deepEqual(notices, []);
});

test('a direct upgrade from 1.0.0 shows the new defaults once after the layout is ready', async () => {
	const { load, notices } = vault();
	const layout = await load({ ready: false });
	assert.deepEqual(notices, []);
	layout.ready();
	assert.equal(notices.length, 1);
	const [{ text, duration }] = notices;
	assert.equal(duration, 5000);
	assert.ok(text.includes('Move Tab to Group v' + manifest.version));
	assert.ok(text.includes('You can now move tabs up and down!'));
	assert.ok(text.includes('Ctrl+Alt+Shift+↑ / ↓'));
	await load();
	await load({ enabled: false });
	await load();
	assert.equal(notices.length, 1);
});

test('an upgrade on a ready workspace preserves unrelated settings', async () => {
	const settings = { custom: { preserve: true } };
	const state = vault(settings);
	await state.load();
	assert.equal(state.notices.length, 1);
	assert.deepEqual(state.data.custom, settings.custom);
});

test('a vault that already handled the vertical moves notice stays silent on upgrade', async () => {
	const { load, notices } = vault({ verticalMovesNoticeHandled: true });
	await load();
	await load();
	assert.deepEqual(notices, []);
});

test('releases after 1.1.x do not announce the vertical moves update', async () => {
	const { load, notices } = vault();
	await load({ version: '1.2.0' });
	assert.deepEqual(notices, []);
});

test('a plugin unloaded during startup does not display a delayed notice', async () => {
	const { load, notices } = vault();
	const layout = await load({ ready: false });
	layout.unload();
	layout.ready();
	assert.deepEqual(notices, []);
});

for (const [index, phase] of ['initial read', 'save', 'verification read'].entries()) {
	test('unloading during the ' + phase + ' stops the announcement and further I/O', async () => {
		const state = vault();
		const layout = await state.load({ unloadAt: index + 1 });
		assert.deepEqual(layout.io, ['read', 'write', 'read'].slice(0, index + 1));
		assert.deepEqual(state.notices, []);
		if (index === 0) assert.equal(state.data, null);
	});
}

test('failed persistence does not cause repeated notices or block commands', async () => {
	const { load, notices } = vault(null, false);
	await load();
	await load();
	assert.deepEqual(notices, []);
});
