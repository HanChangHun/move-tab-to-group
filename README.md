# Move Tab to Group

Use the keyboard to move the active tab left, right, up, or down in Obsidian. The tab stays focused and keeps its navigation history.

[Install in Obsidian](https://community.obsidian.md/plugins/move-tab-to-group) · Desktop only

![The Kyoto tab joins Itinerary on the right, moves into a new group below, then returns to its starting group by moving up and left.](docs/how-it-works.svg)

Move **Kyoto** to the right and it joins **Itinerary**. Move it down and you can read both notes at once. The demo uses [custom hotkeys](#commands-and-hotkeys).

## Try it with two notes

1. In **Settings → Community plugins → Browse**, find **Move Tab to Group**. Install and enable it.
2. Start with a single tab group and open two notes in separate tabs.
3. Open the command palette and run **Move tab to group below** to see one note above the other.
4. Run **Move tab to group above** to bring both tabs back together.

## Commands and hotkeys

Search for `Move tab to` in the command palette or in **Settings → Hotkeys**. No hotkeys are assigned by default.

| Command | Tab position | Example hotkey |
| --- | --- | --- |
| **Move tab to left group** | Last tab | `Ctrl+Alt+←` |
| **Move tab to right group** | First tab | `Ctrl+Alt+→` |
| **Move tab to group above** | Last tab | `Ctrl+Alt+Shift+↑` |
| **Move tab to group below** | First tab | `Ctrl+Alt+Shift+↓` |

On Windows and Linux, `Ctrl+Alt+←` and `Ctrl+Alt+→` may already be assigned to **Navigate back** and **Navigate forward**.

## How tabs move

- If a group already exists in that direction, your tab joins it. Even a lone tab can move this way.
- At the edge of the workspace, a move creates a new group only if another tab can stay behind.
- In a grid, the plugin uses the center of your current group to pick a neighbor. Moving up from the bottom right takes you to the top right. Ties go to the topmost or leftmost group.
- Moves stay within the current window, including popout windows. Sidebar tabs stay in place.

## Manual installation

Download `main.js` and `manifest.json` from the [latest release](https://github.com/HanChangHun/move-tab-to-group/releases/latest). Put both files in `<vault>/.obsidian/plugins/move-tab-to-group/` and enable the plugin in **Settings → Community plugins**.

## Compatibility and support

Tested on Obsidian 1.15.1. The plugin uses internal workspace methods that may change in future versions. If a move goes wrong, please [open an issue](https://github.com/HanChangHun/move-tab-to-group/issues) with your Obsidian version, starting layout, and the command you ran.

[MIT license](LICENSE) · [Star on GitHub](https://github.com/HanChangHun/move-tab-to-group)
