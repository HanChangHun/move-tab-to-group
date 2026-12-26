'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { compileFunction } = require('node:vm');

// Only model the workspace methods the commands use. All moves go through onload().
class Plugin {
	commands = new Map();
	addCommand(command) { this.commands.set(command.id, command); }
}

class WorkspaceSplit {
	constructor(direction, ...groups) {
		this.direction = direction;
		this.children = groups;
		for (const group of groups) group.parent = this;
	}
	getRoot() { return this.parent?.getRoot() ?? this; }
}

class WorkspaceTabs {
	constructor(...names) {
		this.children = names.map(name => ({ name, parent: this }));
	}
	getRoot() { return this.parent.getRoot(); }
	removeChild(leaf) {
		assert.equal(leaf.parent, this);
		this.children.splice(this.children.indexOf(leaf), 1);
		leaf.parent = null;
	}
	insertChild(index, leaf) {
		assert.equal(leaf.parent, null);
		this.children.splice(index, 0, leaf);
		leaf.parent = this;
	}
	selectTab(leaf) { this.selected = leaf; }
}

let rightToLeft = false;
globalThis.document = { body: { classList: { contains: name => name === 'mod-rtl' && rightToLeft } } };

const pluginModule = {};
const source = readFileSync(require.resolve('../main.js'), 'utf8');
compileFunction(source, ['require', 'module'])(name => {
	assert.equal(name, 'obsidian');
	return { Plugin, WorkspaceSplit, WorkspaceTabs };
}, pluginModule);

const rows = (...groups) => new WorkspaceSplit('horizontal', ...groups);
const columns = (...groups) => new WorkspaceSplit('vertical', ...groups);
const tabs = (...names) => new WorkspaceTabs(...names);
const names = group => group.children.map(leaf => leaf.name);

function setup(leaf) {
	const workspace = {
		getMostRecentLeaf: () => leaf,
		setActiveLeaf(tab, options) {
			assert.equal(options.focus, true);
			this.focused = tab;
		},
		splitLeaf(group, tab, axis, before) {
			assert.equal(tab.parent, null);
			this.split = { group, tab, axis, before };
		},
	};
	const plugin = new pluginModule.exports();
	plugin.app = { workspace };
	plugin.onload();
	function run(id) {
		assert.ok(plugin.commands.has(id), 'Missing command: ' + id);
		plugin.commands.get(id).callback();
	}
	return { workspace, run };
}

test('all moves use Ctrl+Alt and only vertical moves add Shift', () => {
	const plugin = new pluginModule.exports();
	plugin.onload();
	const base = ['Ctrl', 'Alt'];
	const shifted = [...base, 'Shift'];
	assert.deepEqual(plugin.commands.get('left').hotkeys, [{ modifiers: base, key: 'ArrowLeft' }]);
	assert.deepEqual(plugin.commands.get('right').hotkeys, [{ modifiers: base, key: 'ArrowRight' }]);
	assert.deepEqual(plugin.commands.get('up').hotkeys, [{ modifiers: shifted, key: 'ArrowUp' }]);
	assert.deepEqual(plugin.commands.get('down').hotkeys, [{ modifiers: shifted, key: 'ArrowDown' }]);
});

test('right-to-left languages mirror left and right, not up and down', () => {
	rightToLeft = true;
	try {
		const from = tabs('A', 'B', 'C');
		const shownOnTheLeft = tabs('D');
		columns(from, shownOnTheLeft);
		setup(from.children[0]).run('left');
		assert.deepEqual(names(shownOnTheLeft), ['D', 'A']);

		const { workspace, run } = setup(from.children[0]);
		run('right');
		assert.equal(workspace.split.before, true);

		const top = tabs('E', 'F');
		const bottom = tabs('G');
		rows(top, bottom);
		setup(top.children[0]).run('down');
		assert.deepEqual(names(bottom), ['G', 'E']);
	} finally {
		rightToLeft = false;
	}
});

for (const [id, layout, axis, before] of [
	['left', columns, 'vertical', true],
	['right', columns, 'vertical', false],
	['up', rows, 'horizontal', true],
	['down', rows, 'horizontal', false],
]) {
	test(id + ' appends the same tab to the end of an existing group', () => {
		const from = tabs('A', 'B', 'C');
		const to = tabs('D', 'E');
		const leaf = from.children[1];
		layout(tabs('F'), ...(before ? [to, from] : [from, to]), tabs('G'));
		const { workspace, run } = setup(leaf);
		run(id);
		assert.deepEqual(names(from), ['A', 'C']);
		assert.deepEqual(names(to), ['D', 'E', 'B']);
		assert.equal(leaf.parent, to);
		assert.equal(to.selected, leaf);
		assert.equal(workspace.focused, leaf);
		assert.equal(workspace.split, undefined);
	});

	test(id + ' keeps tabs in the order they were moved', () => {
		const from = tabs('A', 'B', 'E');
		const to = tabs('C', 'D');
		const [first, second] = from.children;
		layout(...(before ? [to, from] : [from, to]));
		setup(first).run(id);
		setup(second).run(id);
		assert.deepEqual(names(from), ['E']);
		assert.deepEqual(names(to), ['C', 'D', 'A', 'B']);
		assert.equal(to.selected, second);
	});

	test(id + ' creates a group on the requested side at an edge', () => {
		const from = tabs('A', 'B');
		const leaf = from.children[0];
		layout(...(before ? [from, tabs('C')] : [tabs('C'), from]));
		const { workspace, run } = setup(leaf);
		run(id);
		assert.deepEqual(names(from), ['B']);
		assert.equal(workspace.split.group, from);
		assert.equal(workspace.split.tab, leaf);
		assert.equal(workspace.split.axis, axis);
		assert.equal(workspace.split.before, before);
		assert.equal(workspace.focused, leaf);
	});

	test(id + ' leaves a lone tab in place if no group exists on that side', () => {
		const from = tabs('A');
		columns(from);
		const { workspace, run } = setup(from.children[0]);
		run(id);
		assert.deepEqual(names(from), ['A']);
		assert.equal(workspace.split, undefined);
		assert.equal(workspace.focused, undefined);
	});
}

test('up climbs out of a column and chooses the bottom row, then leftmost group', () => {
	const from = tabs('A');
	const target = tabs('B');
	rows(rows(tabs('C'), columns(target, tabs('D'))), columns(tabs('E'), from));
	setup(from.children[0]).run('up');
	assert.deepEqual(names(target), ['B', 'A']);
});

test('right climbs out of a row and chooses the leftmost column, then top group', () => {
	const from = tabs('A');
	const target = tabs('B');
	columns(rows(tabs('C'), from), columns(rows(target, tabs('D')), tabs('E')));
	setup(from.children[0]).run('right');
	assert.deepEqual(names(target), ['B', 'A']);
});

function positioned(name, left, top, width = 100, height = 100) {
	const group = tabs(name);
	const rect = { left, top, width, height, right: left + width, bottom: top + height };
	group.containerEl = { getBoundingClientRect: () => rect };
	return group;
}

test('down picks the aligned column in a grid', () => {
	const from = positioned('A', 100, 0);
	const target = positioned('B', 100, 100);
	rows(columns(positioned('C', 0, 0), from), columns(positioned('D', 0, 100), target));
	setup(from.children[0]).run('down');
	assert.deepEqual(names(target), ['B', 'A']);
});

test('left picks the aligned row in a grid', () => {
	const from = positioned('A', 100, 100);
	const target = positioned('B', 0, 100);
	columns(rows(positioned('C', 0, 0), target), rows(positioned('D', 100, 0), from));
	setup(from.children[0]).run('left');
	assert.deepEqual(names(target), ['B', 'A']);
});

test('up breaks a tie in favor of the leftmost group', () => {
	const from = positioned('A', 0, 100, 200);
	const target = positioned('B', 0, 0);
	rows(columns(target, positioned('C', 100, 0)), from);
	setup(from.children[0]).run('up');
	assert.deepEqual(names(target), ['B', 'A']);
});

test('nested alignment measures the source once and stops at the first exact match', () => {
	const from = positioned('A', 100, 200);
	const target = positioned('B', 100, 100);
	const nested = columns(positioned('C', 0, 100), target);
	nested.containerEl = target.containerEl;
	const later = positioned('D', 200, 100);
	later.containerEl.getBoundingClientRect = () => assert.fail('already found a matching column');
	let reads = 0;
	const measure = from.containerEl.getBoundingClientRect;
	from.containerEl.getBoundingClientRect = () => { reads++; return measure(); };
	rows(columns(nested, later), from);
	setup(from.children[0]).run('up');
	assert.equal(reads, 1);
	assert.deepEqual(names(target), ['B', 'A']);
});

test('a gap between columns selects the nearer edge, even with a hidden sibling', () => {
	const from = positioned('A', 80, 100, 100);
	const target = positioned('B', 140, 0);
	rows(columns(positioned('C', 0, 0), positioned('D', 130, 0, 0), target), from);
	setup(from.children[0]).run('up');
	assert.deepEqual(names(target), ['B', 'A']);
});

test('does not cross the popout root to reach a different window', () => {
	const from = tabs('A');
	const popout = columns(from);
	from.getContainer = () => popout;
	rows(popout, tabs('B'));
	setup(from.children[0]).run('down');
	assert.deepEqual(names(from), ['A']);
});

test('a move within a popout resets sizing and focuses the original leaf before resizing', () => {
	const from = tabs('A');
	const to = tabs('B');
	const popout = columns(from, to);
	from.getContainer = () => popout;
	rows(popout, tabs('C'));
	const leaf = from.children[0];
	const { workspace, run } = setup(leaf);
	const events = [];
	leaf.setDimension = size => {
		assert.equal(leaf.parent, null);
		assert.equal(size, null);
		events.push('reset');
	};
	workspace.requestResize = () => {
		assert.equal(workspace.focused, leaf);
		assert.equal(to.selected, leaf);
		events.push('resize');
	};
	run('right');
	assert.deepEqual(events, ['reset', 'resize']);
	assert.deepEqual(names(to), ['B', 'A']);
});

test('does not move a sidebar tab when no editor is available', () => {
	const sidebar = tabs('A', 'B');
	columns(sidebar);
	const { workspace, run } = setup(null);
	workspace.activeLeaf = sidebar.children[0];
	run('left');
	assert.deepEqual(names(sidebar), ['A', 'B']);
	assert.equal(workspace.split, undefined);
});

for (const [problem, simulate] of [
	['missing getMostRecentLeaf', (from, ws) => { rows(from, tabs('C')); ws.getMostRecentLeaf = undefined; }],
	['missing root lookup', from => { from.getRoot = undefined; }],
	['missing setActiveLeaf', (from, ws) => { rows(from, tabs('C')); ws.setActiveLeaf = undefined; }],
	['missing removeChild', from => { rows(from, tabs('C')); from.removeChild = undefined; }],
	['a detached tab group', () => {}],
	['missing splitLeaf', (from, ws) => { columns(from); ws.splitLeaf = undefined; }],
	['missing insertChild', from => { rows(from, tabs('C')).children[1].insertChild = undefined; }],
	['missing selectTab', from => { rows(from, tabs('C')).children[1].selectTab = undefined; }],
	['stale parent', from => { rows(from, tabs('C')).children.shift(); }],
	['a missing sibling inside the layout', from => { rows(from, tabs('C')).children[1] = null; }],
	['a stale destination', from => {
		const to = tabs('C');
		rows(from, to);
		rows(to);
	}],
	['a stale nested destination', from => {
		const to = tabs('C');
		rows(from, columns(to));
		rows(to);
	}],
	['a disconnected window root', from => {
		rows(from, tabs('C'));
		from.getContainer = () => columns(tabs('D'));
	}],
	['a cyclic parent chain', from => {
		const inner = columns(from);
		const outer = columns(inner);
		inner.children.push(outer);
		outer.parent = inner;
		from.getContainer = () => rows(tabs('C'));
	}],
]) {
	test('keeps the source intact on ' + problem, () => {
		const from = tabs('A', 'B');
		const { workspace, run } = setup(from.children[0]);
		simulate(from, workspace);
		run('down');
		assert.deepEqual(names(from), ['A', 'B']);
		assert.equal(workspace.split, undefined);
		assert.equal(workspace.focused, undefined);
	});
}
