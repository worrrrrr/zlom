import type { Component } from 'svelte';

export type PaneProps = { projectId: string | null };
export type PluginIcon = Component<{ class?: string }>;

export type PluginDefinition = {
	id: string;
	title: string;
	icon: PluginIcon;
	component: Component<PaneProps>;
	shortcut?: string;
	singleton?: boolean;
	showInLauncher?: boolean;
};

export type WorkspaceTab = {
	id: string;
	pluginId: string;
};

export type WorkspacePane = {
	id: string;
	tabs: WorkspaceTab[];
	activeTabId: string;
};

export type SplitDirection = 'horizontal' | 'vertical';

class WorkspaceStore {
	plugins = $state<PluginDefinition[]>([]);
	panes = $state<WorkspacePane[]>([]);
	activePaneId = $state<string | null>(null);
	direction = $state<SplitDirection>('horizontal');
	maximized = $state<string | null>(null);
	launcherOpen = $state(false);
	projectId = $state<string | null>(null);
	chatId = $state<string | null>(null);
	revision = $state(0);

	private sequence = 0;

	private nextId(prefix: string): string {
		this.sequence += 1;
		return `${prefix}-${this.sequence}`;
	}

	register(definition: PluginDefinition) {
		if (this.plugins.some((plugin) => plugin.id === definition.id)) return;
		this.plugins.push(definition);
	}

	registerAll(definitions: PluginDefinition[]) {
		for (const definition of definitions) this.register(definition);
	}

	find(pluginId: string): PluginDefinition | undefined {
		return this.plugins.find((plugin) => plugin.id === pluginId);
	}

	launcherPlugins(): PluginDefinition[] {
		return this.plugins.filter((plugin) => plugin.showInLauncher);
	}

	open(pluginId: string, paneId?: string) {
		const plugin = this.find(pluginId);
		if (!plugin) return;

		if (plugin.singleton) {
			for (const pane of this.panes) {
				const existing = pane.tabs.find((tab) => tab.pluginId === pluginId);
				if (existing) {
					pane.activeTabId = existing.id;
					this.activePaneId = pane.id;
					this.launcherOpen = false;
					return;
				}
			}
		}

		const target =
			this.panes.find((pane) => pane.id === paneId) ??
			this.panes.find((pane) => pane.id === this.activePaneId) ??
			this.panes[0];

		const tab: WorkspaceTab = { id: this.nextId(pluginId), pluginId };

		if (!target) {
			const pane: WorkspacePane = { id: this.nextId('pane'), tabs: [tab], activeTabId: tab.id };
			this.panes.push(pane);
			this.activePaneId = pane.id;
			this.launcherOpen = false;
			return;
		}

		target.tabs.push(tab);
		target.activeTabId = tab.id;
		this.activePaneId = target.id;
		this.launcherOpen = false;
	}

	activateTab(paneId: string, tabId: string) {
		const pane = this.panes.find((entry) => entry.id === paneId);
		if (!pane) return;
		pane.activeTabId = tabId;
		this.activePaneId = paneId;
	}

	activatePane(paneId: string) {
		this.activePaneId = paneId;
	}

	closeTab(paneId: string, tabId: string) {
		const pane = this.panes.find((entry) => entry.id === paneId);
		if (!pane) return;
		const index = pane.tabs.findIndex((tab) => tab.id === tabId);
		if (index === -1) return;
		pane.tabs.splice(index, 1);

		if (pane.tabs.length === 0) {
			this.closePane(paneId);
			return;
		}

		if (pane.activeTabId === tabId) {
			const nextTab = pane.tabs[Math.min(index, pane.tabs.length - 1)];
			pane.activeTabId = nextTab.id;
		}
	}

	split(paneId?: string) {
		const source =
			this.panes.find((pane) => pane.id === (paneId ?? this.activePaneId)) ?? this.panes[0];
		const pluginId = (source ? this.activePluginId(source) : null) ?? 'start';
		const tab: WorkspaceTab = { id: this.nextId(pluginId), pluginId };
		const pane: WorkspacePane = { id: this.nextId('pane'), tabs: [tab], activeTabId: tab.id };
		this.panes.push(pane);
		this.activePaneId = pane.id;
		this.maximized = null;
	}

	closePane(paneId: string) {
		const index = this.panes.findIndex((pane) => pane.id === paneId);
		if (index === -1) return;
		this.panes.splice(index, 1);
		if (this.maximized === paneId) this.maximized = null;

		if (this.panes.length === 0) {
			this.open('start');
			return;
		}

		if (this.activePaneId === paneId) {
			this.activePaneId = this.panes[Math.min(index, this.panes.length - 1)].id;
		}
	}

	activePluginId(pane: WorkspacePane): string | null {
		return pane.tabs.find((tab) => tab.id === pane.activeTabId)?.pluginId ?? null;
	}

	toggleMaximize(paneId: string) {
		this.maximized = this.maximized === paneId ? null : paneId;
	}

	setDirection(direction: SplitDirection) {
		this.direction = direction;
	}

	toggleDirection() {
		this.direction = this.direction === 'horizontal' ? 'vertical' : 'horizontal';
	}

	openLauncher() {
		this.launcherOpen = true;
	}

	closeLauncher() {
		this.launcherOpen = false;
	}

	bump() {
		this.revision += 1;
	}
}

export const workspace = new WorkspaceStore();
