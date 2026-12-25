# Move Tab to Group

Use the keyboard to move the active tab left, right, up, or down in Obsidian. The tab stays focused and keeps its navigation history.

[Install in Obsidian](https://community.obsidian.md/plugins/move-tab-to-group) · Desktop only

![Kyoto moves to the right of Itinerary, splits into a new group below, then moves up and left to return to its starting group.](docs/how-it-works.svg)

Move **Kyoto** to the right and it appears after **Itinerary**. Move it down and you can read both notes at once.

## Try it with two notes

1. In **Settings → Community plugins → Browse**, find **Move Tab to Group**. Install and enable it.
2. Start with a single tab group and open two notes in separate tabs.
3. Press `Ctrl+Alt+Shift+↓` to see one note above the other.
4. Press `Ctrl+Alt+Shift+↑` to bring both tabs back together.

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

[MIT license](LICENSE) · [Star on GitHub](https://github.com/HanChangHun/move-tab-to-group)
