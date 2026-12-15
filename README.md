# Move Tab to Group

Move the active tab left, right, up, or down in Obsidian without reaching for the mouse. The same tab stays focused and keeps its navigation history.

Already working in two panes? Send a tab to the other pane without opening a third. At the edge of the workspace, the same command creates a new group if another tab can stay behind.

![Moving B right puts it before D in the existing group, or creates a new group for B if there is no group on the right.](docs/how-it-works.svg)

## Commands

Open the command palette and search for `Move tab to`.

| Command | Where the tab goes |
| --- | --- |
| **Move tab to left group** | Last tab in the group on the left |
| **Move tab to right group** | First tab in the group on the right |
| **Move tab to group above** | Last tab in the group above |
| **Move tab to group below** | First tab in the group below |

- A lone tab can join an existing group. If there's no group in that direction, it stays put.
- In a grid, moves follow the center of the current group. For example, moving up from the bottom right targets the top right. Ties go to the topmost or leftmost group.
- Moves stay in the current window, including popout windows. Sidebar tabs stay in place.

## Hotkeys

No hotkeys are assigned by default. In **Settings → Hotkeys**, search for `Move tab to` and assign the shortcuts you prefer.

For example, use `Ctrl+Alt+←` and `Ctrl+Alt+→` for left and right, and `Ctrl+Alt+Shift+↑` and `Ctrl+Alt+Shift+↓` for up and down. On Windows and Linux, the first two shortcuts may already be assigned to **Navigate back** and **Navigate forward**.

## Installation

[Open the plugin in the Obsidian community directory](https://community.obsidian.md/plugins/move-tab-to-group) or search for **Move Tab to Group** under **Settings → Community plugins → Browse**. Install and enable it.

For manual installation, download `main.js` and `manifest.json` from the [latest release](https://github.com/HanChangHun/move-tab-to-group/releases/latest) and put them in `<vault>/.obsidian/plugins/move-tab-to-group/`.

## Compatibility

Desktop only. Moving an open tab relies on internal workspace methods. Tested on Obsidian 1.15.1. If an update breaks tab movement, please [open an issue](https://github.com/HanChangHun/move-tab-to-group/issues) with your Obsidian version, starting layout, and the command you ran.

## License

[MIT](LICENSE)
