import { App, Plugin, PluginSettingTab, Setting, MarkdownPostProcessorContext } from "obsidian";
import { ViewPlugin, ViewUpdate, Decoration, DecorationSet, EditorView } from "@codemirror/view";
import { RangeSetBuilder } from "@codemirror/state";

// ── Settings ────────────────────────────────────────────────────────────────

interface CriticMarkupSettings {
	enableAddition: boolean;
	enableDeletion: boolean;
	enableSubstitution: boolean;
	enableComment: boolean;
	enableHighlight: boolean;
	showDelimiters: boolean;
}

const DEFAULT_SETTINGS: CriticMarkupSettings = {
	enableAddition: true,
	enableDeletion: true,
	enableSubstitution: true,
	enableComment: true,
	enableHighlight: true,
	showDelimiters: false,
};

// ── Regex patterns ──────────────────────────────────────────────────────────

const RE_ADDITION = /\{\+\+(.*?)\+\+\}/gs;
const RE_DELETION = /\{--(.*?)--\}/gs;
const RE_SUBSTITUTION = /\{~~(.*?)~>(.*?)~~\}/gs;
const RE_COMMENT = /\{>>(.*?)<<\}/gs;
const RE_HIGHLIGHT = /\{==(.*?)==\}/gs;

// ── CM6 Decoration classes ──────────────────────────────────────────────────

const addMark = Decoration.mark({ class: "critic-add" });
const delMark = Decoration.mark({ class: "critic-del" });
const subDelMark = Decoration.mark({ class: "critic-sub-del" });
const subAddMark = Decoration.mark({ class: "critic-sub-add" });
const commentMark = Decoration.mark({ class: "critic-comment" });
const highlightMark = Decoration.mark({ class: "critic-highlight" });
const delimiterMark = Decoration.mark({ class: "critic-delimiter" });

// ── Helper: build decorations from doc text ─────────────────────────────────

function buildDecorations(view: EditorView, settings: CriticMarkupSettings): DecorationSet {
	const builder = new RangeSetBuilder<Decoration>();
	const doc = view.state.doc;
	const text = doc.sliceString(0);

	interface DecoItem {
		from: number;
		to: number;
		deco: Decoration;
	}

	const items: DecoItem[] = [];

	// Addition: {++content++}
	if (settings.enableAddition) {
		const re = new RegExp(RE_ADDITION.source, "gs");
		let m: RegExpExecArray | null;
		while ((m = re.exec(text)) !== null) {
			const start = m.index;
			const end = start + m[0].length;
			const contentStart = start + 3; // after {++
			const contentEnd = end - 3;     // before ++}
			if (settings.showDelimiters) {
				items.push({ from: start, to: contentStart, deco: delimiterMark });
				items.push({ from: contentEnd, to: end, deco: delimiterMark });
			} else {
				items.push({ from: start, to: contentStart, deco: Decoration.replace({}) });
				items.push({ from: contentEnd, to: end, deco: Decoration.replace({}) });
			}
			if (contentStart < contentEnd) {
				items.push({ from: contentStart, to: contentEnd, deco: addMark });
			}
		}
	}

	// Deletion: {--content--}
	if (settings.enableDeletion) {
		const re = new RegExp(RE_DELETION.source, "gs");
		let m: RegExpExecArray | null;
		while ((m = re.exec(text)) !== null) {
			const start = m.index;
			const end = start + m[0].length;
			const contentStart = start + 3;
			const contentEnd = end - 3;
			if (settings.showDelimiters) {
				items.push({ from: start, to: contentStart, deco: delimiterMark });
				items.push({ from: contentEnd, to: end, deco: delimiterMark });
			} else {
				items.push({ from: start, to: contentStart, deco: Decoration.replace({}) });
				items.push({ from: contentEnd, to: end, deco: Decoration.replace({}) });
			}
			if (contentStart < contentEnd) {
				items.push({ from: contentStart, to: contentEnd, deco: delMark });
			}
		}
	}

	// Substitution: {~~old~>new~~}
	if (settings.enableSubstitution) {
		const re = new RegExp(RE_SUBSTITUTION.source, "gs");
		let m: RegExpExecArray | null;
		while ((m = re.exec(text)) !== null) {
			const start = m.index;
			const end = start + m[0].length;
			const oldText = m[1];
			const newText = m[2];
			const oldStart = start + 3; // after {~~
			const oldEnd = oldStart + oldText.length;
			const arrowStart = oldEnd;     // ~>
			const arrowEnd = arrowStart + 2;
			const newStart = arrowEnd;
			const newEnd = end - 3;        // before ~~}

			if (settings.showDelimiters) {
				items.push({ from: start, to: oldStart, deco: delimiterMark });         // {~~
				items.push({ from: arrowStart, to: arrowEnd, deco: delimiterMark });    // ~>
				items.push({ from: end - 3, to: end, deco: delimiterMark });            // ~~}
			} else {
				items.push({ from: start, to: oldStart, deco: Decoration.replace({}) });
				items.push({ from: arrowStart, to: arrowEnd, deco: Decoration.replace({}) });
				items.push({ from: end - 3, to: end, deco: Decoration.replace({}) });
			}
			if (oldStart < oldEnd) {
				items.push({ from: oldStart, to: oldEnd, deco: subDelMark });
			}
			if (newStart < newEnd) {
				items.push({ from: newStart, to: newEnd, deco: subAddMark });
			}
		}
	}

	// Comment: {>>content<<}
	if (settings.enableComment) {
		const re = new RegExp(RE_COMMENT.source, "gs");
		let m: RegExpExecArray | null;
		while ((m = re.exec(text)) !== null) {
			const start = m.index;
			const end = start + m[0].length;
			const contentStart = start + 3;
			const contentEnd = end - 3;
			if (settings.showDelimiters) {
				items.push({ from: start, to: contentStart, deco: delimiterMark });
				items.push({ from: contentEnd, to: end, deco: delimiterMark });
			} else {
				items.push({ from: start, to: contentStart, deco: Decoration.replace({}) });
				items.push({ from: contentEnd, to: end, deco: Decoration.replace({}) });
			}
			if (contentStart < contentEnd) {
				items.push({ from: contentStart, to: contentEnd, deco: commentMark });
			}
		}
	}

	// Highlight: {==content==}
	if (settings.enableHighlight) {
		const re = new RegExp(RE_HIGHLIGHT.source, "gs");
		let m: RegExpExecArray | null;
		while ((m = re.exec(text)) !== null) {
			const start = m.index;
			const end = start + m[0].length;
			const contentStart = start + 3;
			const contentEnd = end - 3;
			if (settings.showDelimiters) {
				items.push({ from: start, to: contentStart, deco: delimiterMark });
				items.push({ from: contentEnd, to: end, deco: delimiterMark });
			} else {
				items.push({ from: start, to: contentStart, deco: Decoration.replace({}) });
				items.push({ from: contentEnd, to: end, deco: Decoration.replace({}) });
			}
			if (contentStart < contentEnd) {
				items.push({ from: contentStart, to: contentEnd, deco: highlightMark });
			}
		}
	}

	// Sort by from position (required by RangeSetBuilder)
	items.sort((a, b) => a.from - b.from || a.to - b.to);

	for (const item of items) {
		builder.add(item.from, item.to, item.deco);
	}

	return builder.finish();
}

// ── Plugin ──────────────────────────────────────────────────────────────────

export default class CriticMarkupPlugin extends Plugin {
	settings: CriticMarkupSettings = DEFAULT_SETTINGS;

	async onload() {
		await this.loadSettings();

		// CM6 ViewPlugin for Live Preview
		this.registerEditorExtension(this.buildViewPlugin());

		// Reading mode post-processor
		this.registerMarkdownPostProcessor(
			(el: HTMLElement, _ctx: MarkdownPostProcessorContext) => {
				this.processReadingMode(el);
			}
		);

		this.addSettingTab(new CriticMarkupSettingTab(this.app, this));
	}

	private buildViewPlugin() {
		const settingsRef = () => this.settings;
		return ViewPlugin.fromClass(
			class {
				decorations: DecorationSet;
				constructor(view: EditorView) {
					this.decorations = buildDecorations(view, settingsRef());
				}
				update(update: ViewUpdate) {
					if (update.docChanged || update.viewportChanged) {
						this.decorations = buildDecorations(update.view, settingsRef());
					}
				}
			},
			{ decorations: (v) => v.decorations }
		);
	}

	private processReadingMode(el: HTMLElement) {
		// Process all paragraph-level elements that may contain critic markup
		const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
		const textNodes: Text[] = [];
		let node: Text | null;
		while ((node = walker.nextNode() as Text | null)) {
			if (node.nodeValue && /\{(\+\+|--|~~|>>|==)/.test(node.nodeValue)) {
				textNodes.push(node);
			}
		}

		for (const textNode of textNodes) {
			let html = textNode.nodeValue || "";

			// Substitution must run before deletion to avoid partial matches
			if (this.settings.enableSubstitution) {
				html = html.replace(RE_SUBSTITUTION, (_match, oldText: string, newText: string) => {
					return `<span class="critic-sub-del">${this.escapeHtml(oldText)}</span><span class="critic-sub-add">${this.escapeHtml(newText)}</span>`;
				});
			}

			if (this.settings.enableAddition) {
				html = html.replace(RE_ADDITION, (_match, content: string) => {
					return `<span class="critic-add">${this.escapeHtml(content)}</span>`;
				});
			}

			if (this.settings.enableDeletion) {
				html = html.replace(RE_DELETION, (_match, content: string) => {
					return `<span class="critic-del">${this.escapeHtml(content)}</span>`;
				});
			}

			if (this.settings.enableComment) {
				html = html.replace(RE_COMMENT, (_match, content: string) => {
					return `<span class="critic-comment" title="${this.escapeAttr(content)}">${this.escapeHtml(content)}</span>`;
				});
			}

			if (this.settings.enableHighlight) {
				html = html.replace(RE_HIGHLIGHT, (_match, content: string) => {
					return `<span class="critic-highlight">${this.escapeHtml(content)}</span>`;
				});
			}

			if (html !== textNode.nodeValue) {
				const wrapper = document.createElement("span");
				wrapper.innerHTML = html;
				textNode.parentNode?.replaceChild(wrapper, textNode);
			}
		}
	}

	private escapeHtml(text: string): string {
		return text
			.replace(/&/g, "&amp;")
			.replace(/</g, "&lt;")
			.replace(/>/g, "&gt;")
			.replace(/"/g, "&quot;");
	}

	private escapeAttr(text: string): string {
		return this.escapeHtml(text).replace(/'/g, "&#39;");
	}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}
}

// ── Settings Tab ────────────────────────────────────────────────────────────

class CriticMarkupSettingTab extends PluginSettingTab {
	plugin: CriticMarkupPlugin;

	constructor(app: App, plugin: CriticMarkupPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		containerEl.createEl("h2", { text: "CriticMarkup Rendering" });

		new Setting(containerEl)
			.setName("Enable additions")
			.setDesc("Render {++added text++} with green underline.")
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.enableAddition)
					.onChange(async (value) => {
						this.plugin.settings.enableAddition = value;
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName("Enable deletions")
			.setDesc("Render {--deleted text--} with red strikethrough.")
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.enableDeletion)
					.onChange(async (value) => {
						this.plugin.settings.enableDeletion = value;
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName("Enable substitutions")
			.setDesc("Render {~~old~>new~~} with strikethrough and underline.")
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.enableSubstitution)
					.onChange(async (value) => {
						this.plugin.settings.enableSubstitution = value;
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName("Enable comments")
			.setDesc("Render {>>comment<<} with yellow background and tooltip.")
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.enableComment)
					.onChange(async (value) => {
						this.plugin.settings.enableComment = value;
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName("Enable highlights")
			.setDesc("Render {==highlighted text==} with yellow background.")
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.enableHighlight)
					.onChange(async (value) => {
						this.plugin.settings.enableHighlight = value;
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName("Show delimiters")
			.setDesc("Show CriticMarkup delimiters ({++, --}, etc.) instead of hiding them.")
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.showDelimiters)
					.onChange(async (value) => {
						this.plugin.settings.showDelimiters = value;
						await this.plugin.saveSettings();
					})
			);
	}
}
