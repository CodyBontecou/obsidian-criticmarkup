# CriticMarkup Rendering

An Obsidian plugin that renders [CriticMarkup](https://criticmarkup.com/) syntax in both Live Preview and Reading mode.

## Supported Syntax

| Markup | Syntax | Rendering |
|---|---|---|
| Addition | `{++added text++}` | Green underlined text |
| Deletion | `{--deleted text--}` | Red strikethrough text |
| Substitution | `{~~old text~>new text~~}` | Old with strikethrough, new with underline |
| Comment | `{>>comment text<<}` | Yellow background with tooltip |
| Highlight | `{==highlighted text==}` | Yellow highlight background |

## Features

- **Live Preview**: CM6 ViewPlugin renders CriticMarkup decorations inline as you type
- **Reading Mode**: MarkdownPostProcessor transforms CriticMarkup into styled HTML spans
- **Configurable**: Toggle each markup type on/off independently
- **Delimiter visibility**: Choose to show or hide the CriticMarkup delimiters

## Settings

- **Enable additions** – toggle `{++ ++}` rendering
- **Enable deletions** – toggle `{-- --}` rendering
- **Enable substitutions** – toggle `{~~ ~> ~~}` rendering
- **Enable comments** – toggle `{>> <<}` rendering
- **Enable highlights** – toggle `{== ==}` rendering
- **Show delimiters** – display markup delimiters instead of hiding them

## Installation

### From Community Plugins

1. Open **Settings → Community Plugins → Browse**
2. Search for "CriticMarkup Rendering"
3. Click **Install**, then **Enable**

### Manual Installation

1. Copy `main.js`, `manifest.json`, and `styles.css` into your vault's `.obsidian/plugins/obsidian-criticmarkup/` folder
2. Enable the plugin in Obsidian Settings → Community Plugins

## Development

```bash
npm install
npm run build    # production build
npm run dev      # development build with sourcemaps
```


## Inspiration

This plugin was built in response to a request by u/AlexanderP79 in [this Reddit thread](https://www.reddit.com/r/ObsidianMD/comments/1r8vw0w/anyone_have_a_plugin_request/) — reliable CriticMarkup rendering in Live Preview and Reading mode.

## Author

Cody Bontecou

## License

MIT
