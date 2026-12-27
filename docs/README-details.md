# Move Tab to Group commands and layouts

[Back to Move Tab to Group](../README.md)

## Commands and hotkeys

Search for `Move tab to` in the command palette to run a command or in **Settings → Hotkeys** to change its shortcut.

| Command | Default hotkey |
| --- | --- |
| **Move tab to left group** | `Ctrl+Alt+←` |
| **Move tab to right group** | `Ctrl+Alt+→` |
| **Move tab to group above** | `Ctrl+Alt+Shift+↑` |
| **Move tab to group below** | `Ctrl+Alt+Shift+↓` |

On **Windows and Linux**, Obsidian already uses `Ctrl+Alt+←` and `Ctrl+Alt+→` for **Navigate back** and **Navigate forward**, and its own commands win over a plugin's defaults. To move tabs with these keys, open **Settings → Hotkeys** and change the two navigation shortcuts, for example to `Alt+←` and `Alt+→`.

## How tabs move

- In every direction, your tab goes to the far right of the destination group. Move several tabs there and they stay in the order you moved them.
- Even the last tab in a group can join an existing group.
- At the edge of the workspace, a move creates a new group only if another tab can stay behind.
- In a grid, the plugin uses the center of your current group to pick a neighbor. Moving up from the bottom right takes you to the top right. Ties go to the topmost or leftmost group.
- Moves stay within the current window, including popout windows. Sidebar tabs stay in place.

## Manual installation

Download `main.js` and `manifest.json` from the [latest release](https://github.com/HanChangHun/move-tab-to-group/releases/latest). Put both files in `<vault>/.obsidian/plugins/move-tab-to-group/` and enable the plugin in **Settings → Community plugins**.

## Compatibility and support

Tested on Obsidian 1.15.1. The plugin uses internal workspace methods that may change in future versions. If a move goes wrong, please [open an issue](https://github.com/HanChangHun/move-tab-to-group/issues) with your Obsidian version, starting layout, and the command you ran.
