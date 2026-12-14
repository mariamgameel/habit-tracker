export function applyTheme(theme = 'system') {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const shouldUseDark = theme === 'dark' || (theme === 'system' && mediaQuery.matches);

    document.documentElement.classList.toggle('dark', shouldUseDark);
    document.documentElement.style.colorScheme = shouldUseDark ? 'dark' : 'light';

    return shouldUseDark;
}
