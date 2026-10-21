# Ash's Claude Code mods

Private. One marketplace, `ash-mods`, holding every mod I use, so each of my computers can install them.

| Mod | What it does |
| --- | --- |
| `villager-hp` | Session and weekly limits as a villager health card, with a weekly pace hourglass |
| `lgtm-flash` | The LGTM ship sails past after Claude changes code |
| `logan-tools` | Logan AI launcher above the prompt, and the Rapid deployment router |
| `town-bell` | Rings the town bell when a test, build or install fails |
| `self-improve` | Auto improve for my Claude artifacts, from my Self Improve dashboard |
| `hackerman` | A busy developer screen while Claude works, after `/hack on` |

## Set up a computer

This repository is private, so the computer needs to be signed in to GitHub as Ashley-Pettit first.

1. **Sign in to GitHub.** In a terminal, run `gh auth login` and follow the prompts. Without the GitHub CLI, Git for Windows asks you to sign in in the browser the first time it reaches GitHub, which also works.
2. **Start Claude Code** (`claude` in a terminal).
3. **Install the mods you want**, one line each:

   ```
   /plugin install villager-hp --marketplace Ashley-Pettit/claude-mods
   /plugin install lgtm-flash --marketplace Ashley-Pettit/claude-mods
   /plugin install logan-tools --marketplace Ashley-Pettit/claude-mods
   /plugin install town-bell --marketplace Ashley-Pettit/claude-mods
   /plugin install self-improve --marketplace Ashley-Pettit/claude-mods
   /plugin install hackerman --marketplace Ashley-Pettit/claude-mods
   ```

   The first time, it asks whether to add the marketplace: type `y`. Then press Enter for the scope.
4. **Start a new chat** to load them.

## Keep them up to date

On a computer that installed them, run `/plugin marketplace update ash-mods`, then start a new chat.

## Changing a mod

The main computer runs the mods straight from `C:\Users\Ash\claude-mods` (through `CLAUDE_CODE_PLUGIN_DIRS`), so don't also install them from the marketplace there. After changing one:

1. Bump its `version` in `<mod>/.claude-plugin/plugin.json`. The other computers only pick up a new version.
2. Commit and push.
