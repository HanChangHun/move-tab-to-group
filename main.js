'use strict';

const { Notice, Plugin, WorkspaceTabs, WorkspaceSplit } = require('obsidian');

// Obsidian names splits by the divider, so a horizontal split stacks groups.
const moves = [
	{ id: 'left',  name: 'Move tab to left group',  axis: 'vertical',   step: -1, key: 'ArrowLeft' },
	{ id: 'right', name: 'Move tab to right group', axis: 'vertical',   step:  1, key: 'ArrowRight' },
	{ id: 'up',    name: 'Move tab to group above', axis: 'horizontal', step: -1, key: 'ArrowUp' },
	{ id: 'down',  name: 'Move tab to group below', axis: 'horizontal', step:  1, key: 'ArrowDown' },
];

class MoveTabToGroup extends Plugin {
	onload() {
		for (const { id, name, axis, step, key } of moves) {
			const modifiers = axis === 'horizontal' ? ['Ctrl', 'Alt', 'Shift'] : ['Ctrl', 'Alt'];
			this.addCommand({ id, name, hotkeys: [{ modifiers, key }], callback: () => this.move(axis, step) });
		}
		if (this.manifest?.version?.startsWith('1.1.')) return this.announceVerticalMoves();
	}

	async announceVerticalMoves() {
		// 1.0.0 saved no version. Obsidian keeps the ID enabled during an update
		// but only adds it after onload on first enable. Check before awaiting.
		const wasEnabled = this.app.plugins?.enabledPlugins?.has?.(this.manifest.id);
		// Unload can happen during any settings operation, even the first read.
		let unloaded = false;
		this.register(() => { unloaded = true; });
		try {
			const data = await this.loadData();
			if (unloaded || data === undefined || data?.verticalMovesNoticeHandled) return;

			// Mark fresh installs too, so the next startup stays silent. If the
			// vault cannot persist the flag, avoid showing a recurring notice.
			await this.saveData({ ...data, verticalMovesNoticeHandled: true });
			if (unloaded || !wasEnabled) return;
			const saved = await this.loadData();
			if (unloaded || !saved?.verticalMovesNoticeHandled) return;
		} catch {
			// A settings I/O failure must not disable tab movement.
			return;
		}

		this.app.workspace.onLayoutReady(() => {
			if (unloaded) return;
			const message = document.createDocumentFragment();
			const title = document.createElement('strong');
			title.textContent = this.manifest.name + ' v' + this.manifest.version;
			message.append(title, document.createElement('br'),
				'You can now move tabs up and down!', document.createElement('br'),
				'Ctrl+Alt+Shift+↑ / ↓ (default hotkeys)');
			new Notice(message, 5000);
		});
	}

	move(axis, step) {
		const ws = this.app.workspace;
		if (typeof ws.getMostRecentLeaf !== 'function' || typeof ws.setActiveLeaf !== 'function') return;
		// Right-to-left interface languages mirror side-by-side groups.
		if (axis === 'vertical' && document.body.classList.contains('mod-rtl')) step = -step;
		// The most recent editor can be in a popout. Exclude sidebar tabs.
		const leaf = ws.getMostRecentLeaf();
		const group = leaf?.parent;
		if (!(group instanceof WorkspaceTabs) || !Array.isArray(group.children) || !group.children.includes(leaf)) return;

		// Check the undocumented workspace methods before detaching the live tab.
		const target = findNeighbourGroup(group, axis, step);
		if (target === undefined || typeof group.removeChild !== 'function') return;
		if (target) {
			if (!Array.isArray(target.children) || typeof target.insertChild !== 'function'
				|| typeof target.selectTab !== 'function') return;
		} else if (group.children.length < 2 || typeof ws.splitLeaf !== 'function') {
			// Splitting off the only tab would recreate the same layout.
			return;
		}

		group.removeChild(leaf);
		leaf.setDimension?.(null);
		if (target) {
			target.insertChild(target.children.length, leaf);
			target.selectTab(leaf);
		} else {
			ws.splitLeaf(group, leaf, axis, step < 0);
		}
		ws.setActiveLeaf(leaf, { focus: true });
		ws.requestResize?.();
	}
}

// A null target means we reached the edge. An invalid tree returns undefined
// so a stale parent or an unexpected Obsidian layout cannot trigger a split.
function findNeighbourGroup(group, axis, step) {
	// Obsidian's root lookup may itself follow the parent pointer.
	if (!(group.parent instanceof WorkspaceSplit)) return;
	const root = group.getContainer?.() ?? group.getRoot?.();
	if (!(root instanceof WorkspaceSplit)) return;
	// Remember the nearest sibling, but verify that the entire source path
	// still belongs to this window before committing to the move.
	let sibling;
	let node = group;
	const seen = new Set();
	while (node !== root) {
		if (seen.has(node)) return;
		seen.add(node);
		const parent = node.parent;
		if (!(parent instanceof WorkspaceSplit) || !Array.isArray(parent.children)) return;
		const index = parent.children.indexOf(node);
		if (index < 0) return;
		const next = index + step;
		if (!sibling && parent.direction === axis && next >= 0 && next < parent.children.length) {
			sibling = parent.children[next];
			if (sibling === node || sibling?.parent !== parent) return;
		}
		node = parent;
	}
	return sibling ? edgeGroup(sibling, group, axis, step) : null;
}

// Follow the facing edge of a nested split. Across the other axis, stay
// aligned with the source (e.g. bottom right -> top right in a 2x2 layout).
function edgeGroup(node, source, axis, step) {
	let sourceRect;
	while (node instanceof WorkspaceSplit) {
		const children = node.children;
		if (!Array.isArray(children) || !children.length) return;
		let child;
		if (node.direction === axis) {
			child = children[step > 0 ? 0 : children.length - 1];
		} else {
			sourceRect ??= source.containerEl?.getBoundingClientRect?.();
			child = alignedChild(children, sourceRect, axis);
		}
		if (child?.parent !== node) return;
		node = child;
	}
	if (node instanceof WorkspaceTabs) return node;
}

function alignedChild(children, rect, axis) {
	const [start, size] = axis === 'horizontal' ? ['left', 'width'] : ['top', 'height'];
	if (!rect?.[size]) return children[0];
	const center = rect[start] + rect[size] / 2;
	let best = children[0];
	let distance = Infinity;
	for (const child of children) {
		const box = child?.containerEl?.getBoundingClientRect?.();
		if (!box?.[size]) continue;
		const gap = Math.max(box[start] - center, center - box[start] - box[size], 0);
		// Keep the topmost or leftmost child on ties.
		if (gap === 0) return child;
		if (gap < distance) {
			best = child;
			distance = gap;
		}
	}
	return best;
}

module.exports = MoveTabToGroup;
