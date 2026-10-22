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
2. **Add the marketplace and install every mod.** In PowerShell:

   ```powershell
   claude plugin marketplace add Ashley-Pettit/claude-mods
   foreach ($m in 'villager-hp','lgtm-flash','logan-tools','town-bell','self-improve','hackerman') { claude plugin install "$m@ash-mods" }
   ```

   To install only some, run `claude plugin install <mod>@ash-mods` for each one you want.

   Without PowerShell, type these into Claude Code itself instead, one at a time:

   ```
   /plugin marketplace add Ashley-Pettit/claude-mods
   /plugin install villager-hp@ash-mods
   /plugin install lgtm-flash@ash-mods
   /plugin install logan-tools@ash-mods
   /plugin install town-bell@ash-mods
   /plugin install self-improve@ash-mods
   /plugin install hackerman@ash-mods
   ```

   Or, in Command Prompt (cmd), after the `marketplace add` line:
   `for %m in (villager-hp lgtm-flash logan-tools town-bell self-improve hackerman) do claude plugin install %m@ash-mods`
3. **Start a new chat** to load them.

## Where `/plugin` isn't available

This is how the main computer runs them, and it needs no PowerShell, git or `/plugin`:

1. Signed in to GitHub in the browser, download https://github.com/Ashley-Pettit/claude-mods/archive/refs/heads/main.zip
2. Extract it into your user folder (`C:\Users\<you>`) and rename the extracted `claude-mods-main` folder to `claude-mods`.
3. Press Win+R, run `notepad %USERPROFILE%\.claude\settings.json`, and add this, with `<you>` replaced by your Windows user name (keep anything already in the file):

   ```json
   {
     "env": {
       "CLAUDE_CODE_PLUGIN_DIRS": "C:\\Users\\<you>\\claude-mods\\claude-hp;C:\\Users\\<you>\\claude-mods\\lgtm-flash;C:\\Users\\<you>\\claude-mods\\logan-tools;C:\\Users\\<you>\\claude-mods\\town-bell;C:\\Users\\<you>\\claude-mods\\self-improve;C:\\Users\\<you>\\claude-mods\\hackerman"
     }
   }
   ```

4. Quit and reopen Claude, then start a new chat. To update, download and extract the zip again over the old folder.

## Keep them up to date

In PowerShell, then start a new chat:

```powershell
claude plugin marketplace update ash-mods
foreach ($m in 'villager-hp','lgtm-flash','logan-tools','town-bell','self-improve','hackerman') { claude plugin update "$m@ash-mods" }
```

## Changing a mod

The main computer runs the mods straight from `C:\Users\Ash\claude-mods` (through `CLAUDE_CODE_PLUGIN_DIRS`), so don't also install them from the marketplace there. After changing one:

1. Bump its `version` in `<mod>/.claude-plugin/plugin.json`. The other computers only pick up a new version.
2. Commit and push.
