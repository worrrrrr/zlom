export type ThemeMode = 'system' | 'light' | 'dark';
export type AccentTheme = 'mono' | 'violet' | 'emerald';

const MODE_KEY = 'zlom:mode';
const ACCENT_KEY = 'zlom:accent';

class ThemeStore {
	mode = $state<ThemeMode>('system');
	accent = $state<AccentTheme>('mono');
	ready = $state(false);

	init() {
		if (typeof window === 'undefined') return;
		const storedMode = window.localStorage.getItem(MODE_KEY);
		const storedAccent = window.localStorage.getItem(ACCENT_KEY);
		if (storedMode === 'light' || storedMode === 'dark' || storedMode === 'system')
			this.mode = storedMode;
		if (storedAccent === 'mono' || storedAccent === 'violet' || storedAccent === 'emerald') {
			this.accent = storedAccent;
		}
		this.ready = true;
		this.apply();
	}

	apply() {
		if (typeof document === 'undefined') return;
		const root = document.documentElement;
		if (this.mode === 'system') root.removeAttribute('data-theme');
		else root.dataset.theme = this.mode;

		if (this.accent === 'mono') delete root.dataset.accent;
		else root.dataset.accent = this.accent;

		window.localStorage.setItem(MODE_KEY, this.mode);
		window.localStorage.setItem(ACCENT_KEY, this.accent);
	}

	setMode(mode: ThemeMode) {
		this.mode = mode;
		this.apply();
	}

	setAccent(accent: AccentTheme) {
		this.accent = accent;
		this.apply();
	}
}

export const theme = new ThemeStore();
