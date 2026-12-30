# ViewPortal MCP

ViewPortal lets your coding agent check a local or live web page at phone, tablet and desktop sizes in one call. It returns a verdict, screenshots with the browser bars drawn in, and numbered issues with CSS selectors.

The MCP server ships inside [ViewPortal for Mac](https://viewport.al/mcp). The `viewportal-mcp` npm package finds the installed app and starts its server over stdio.

## Requirements and price

You need macOS 15 or later and the Mac app. The 7-day free trial starts when you first open the app and includes every MCP tool. No card or account is needed to try it.

After the trial, agent tools require a [ViewPortal licence](https://viewport.al/buy) at **£49 once**, including VAT, for up to three Macs. Pay once. Every future update included. [ViewPortal Pro](https://viewport.al/terms#ios) is a separate purchase for iPhone and iPad.

## Check a page on phones

Try asking your agent “QC http://localhost:3000 on phones”. The `phones` preset checks three iPhone profiles and a Pixel 9. Here’s a real `qc_url` run on a test page with deliberate faults. Only the screenshot paths have been left out.

```text
FAIL · 8 issues on 4 targets (phones, light) · run 20261122-021725-ipcl
1. all 4 targets: sideways scroll 307–372px — #readout, div.wide
2. all 4 targets: 1 broken image — img
3. all 4 targets: 2 console errors, 1 failed request — fixture deliberate console error, HTTP 404
4. all 4 targets: text contrast 1.3:1 — p.low
5. all 4 targets: 3 tap targets under 44–48px — a.tiny, #small (min 17px)
6. all 4 targets: 100vh can extend under expanded browser bars — div.hero
7. iPhone 17, iPhone 17 Pro Max, iPhone SE (Safari 27.2): selected browser may ignore theme-color
8. iPhone 17, iPhone 17 Pro Max, iPhone SE (Safari 27.2): small input text may trigger focus zoom — #small
```

To investigate the sideways scroll, start with `#readout` and `div.wide`. The last finding flags a possible focus zoom on the three Safari profiles. [See the full run and screenshot filenames](https://viewport.al/mcp#runs).

## Install

1. [Download ViewPortal for Mac](https://viewport.al/download/mac), move it to Applications and open it.
2. In **Settings › Agent access**, turn on **Let coding agents use ViewPortal** and press **Install engines** (Chromium, WebKit and Firefox).
3. Under **Connect**, press **Install** for Claude Code, Codex or Cursor, then restart your client. The built-in Codex installer lets ViewPortal tools run without prompting each time.

### Manual setup

If you prefer to configure your client yourself, complete steps 1 and 2, then choose one option below. The npm launcher requires Node.js 18 or later; if you would rather skip Node.js, use the bundled command below instead (the app includes its own runtime).

**Claude Code**

```bash
claude mcp add --scope user viewportal -- npx -y viewportal-mcp
```

**Cursor** (`~/.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "viewportal": { "command": "npx", "args": ["-y", "viewportal-mcp"] }
  }
}
```

**Codex** (`~/.codex/config.toml`)

```toml
[mcp_servers.viewportal]
command = "npx"
args = ["-y", "viewportal-mcp"]
startup_timeout_sec = 60
tool_timeout_sec = 900
```

**Using the bundled command directly**

Set the stdio command to `/Applications/ViewPortal.app/Contents/Resources/qc/viewportal-qc` and pass `mcp` as its only argument. This works without a separate Node.js installation.

## What to try next

- “Check the checkout page in light and dark mode.” Use `dual_theme` to get labelled pairs on the same profiles.
- “Compare http://localhost:3000 with http://localhost:3001 on phones.” Use `compare` for pixel differences between two URLs.
- “Save the basket and checkout pages as a project called shop, using the phones preset.” Later, ask “Run shop QC” to repeat the checks.

With just a URL, `qc_url` uses `common` (seven targets). Choose `phones`, `iphones`, `android`, `tablets`, `desktop` or `windows` to focus on one device group. Use `everything` for a mix of phones, tablets and desktops, or `full` for the whole catalogue. Call `list_presets` for the target counts in your version.

## Tool reference

The tables list the input fields exposed by the MCP server. A dash means no fields in that column.

### Check pages

| Tool | Required | Optional |
| --- | --- | --- |
| `qc_url` | `url` | `preset`, `devices`, `browsers`, `profile`, `orientations`, `engines`, `themes`, `toolbar`, `chrome`, `full_page`, `checks`, `block_analytics`, `wait_for`, `detail`, `include_images` |
| `batch` | `urls` | `preset`, `devices`, `browsers`, `profile`, `orientations`, `engines`, `themes`, `toolbar`, `chrome`, `full_page`, `checks`, `block_analytics`, `wait_for`, `detail`, `include_images` |
| `dual_theme` | `url` | `preset`, `devices`, `browsers`, `profile`, `orientations`, `engines`, `toolbar`, `block_analytics`, `wait_for`, `detail`, `include_images` |
| `compare` | `url_a`, `url_b` | `preset`, `devices`, `browsers`, `profile`, `orientations`, `engines`, `themes`, `threshold`, `block_analytics`, `detail`, `include_images` |

- Pass one to 20 URLs to `batch`. For each of these four tools, choose a `preset` or specify `devices` and `browsers`. For one device and browser, `profile` can specify `os`, `version`, `layout`, `posture`, `navigationMode` and `tabCount`.
- `checks` accepts a list drawn from `viewport`, `overflow`, `images`, `console`, `contrast`, `tap_targets` and `quirks`. On mobile profiles, Quirk Lens can flag issues such as `100vh` content under expanded browser bars.
- Use `wait_for` with `selector`, `ms` or `network_idle` to let the page settle. Choose `expanded`, `collapsed` or `both` for `toolbar`. The `compare` pixel threshold ranges from 0 to 1 and defaults to 0.1.
- Results are compact by default. Set `detail` to `"full"` for the complete report. Screenshots come back inline for runs of up to four targets; set `include_images` to `true` to get them for larger runs, or `false` to leave them out. `get_run` leaves them out unless you ask.

### Save projects and revisit results

| Tool | Required | Optional | Purpose |
| --- | --- | --- | --- |
| `save_project` | `name`, `urls` | `preset`, `targets`, `title`, `themes`, `checks`, `wait_for`, `notes`, `replace` | Save a repeatable set of checks. Supply a preset, at least one target or both. |
| `list_projects` | — | — | Find saved projects. |
| `run_project` | `name` | `url`, `origin`, `detail`, `include_images` | Run the saved URLs or override the page or origin. |
| `delete_project` | `name` | — | Delete a saved project. |
| `list_runs` | — | `limit` | Find recent runs and their IDs. |
| `get_run` | `run_id` | `target`, `detail`, `include_images` | Read a run by ID or use `"latest"`. |

Each entry in `targets` needs a `device` and can include `browser`, `orientation` and `exact`. The `exact` object takes the same fields as `profile`.

### Discover devices and engines

| Tool | Required | Optional | Purpose |
| --- | --- | --- | --- |
| `get_started` | — | — | Get setup help. |
| `list_presets` | — | — | See device sets and target counts. |
| `list_devices` | — | `family`, `os`, `id`, `ids`, `detail`, `cursor`, `limit` | Find device IDs and sizes. |
| `list_browsers` | — | `platform`, `id`, `ids`, `detail`, `cursor`, `limit` | Find browser versions and layouts. |
| `list_engines` | — | — | Check installed engines and download progress. |
| `install_engine` | `engine` | — | Download `chromium`, `webkit` or `firefox`. |

## Where it runs

ViewPortal renders pages and saves reports and screenshots on your Mac. It can reach localhost and sites on your local network. Browser profiles use measured device sizes and browser-bar layouts. With Xcode installed, you can also capture Safari screenshots in the iOS Simulator.

The launcher uses stdio. You can enable a separate loopback HTTP endpoint in Agent access. The app also contacts the licence and update services and downloads the engines you select.

## How the launcher finds the app

`npx -y viewportal-mcp` checks `/Applications`, then `~/Applications`, then Spotlight. It skips Xcode build products, archives, the Bin and mounted volumes in Spotlight results. For a custom location, set `VIEWPORTAL_QC` to the full path of `Contents/Resources/qc/viewportal-qc` inside the app. This overrides the search.

The launcher runs `viewportal-qc mcp` and passes through standard input, standard output and extra arguments. The [MIT licence](https://github.com/flavrwebdev/viewportal-mcp/blob/HEAD/LICENSE) covers the launcher. ViewPortal for Mac has its own [terms](https://viewport.al/terms#desktop).

## Links

- [Setup guide and real runs](https://viewport.al/mcp)
- [How to get Claude Code to check your site on every screen size](https://viewport.al/guides/claude-code-check-every-screen-size)
- [Guide: MCP servers for testing your site at different screen sizes](https://viewport.al/guides/mcp-server-responsive-testing)
- [ViewPortal MCP on Glama](https://glama.ai/mcp/servers/flavrwebdev/viewportal-mcp)
- [Email support](mailto:support@flavrapps.com)

Made by Flavr Web Dev Ltd.
