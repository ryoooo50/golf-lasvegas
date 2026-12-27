/** 圏外でも起動できるように、画面の表示に必要なファイルを端末に保存する Service Worker を登録する */
export function registerServiceWorker(): void {
    if (__DEV__ || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

    const register = async () => {
        await navigator.serviceWorker.register('/sw.js');
        const { active } = await navigator.serviceWorker.ready;
        // 初回は登録前に読み込んだファイル（フォントなど）が保存されないので、一覧を渡して保存させる
        const urls = performance.getEntriesByType('resource')
            .map(entry => entry.name)
            .filter(url => url.startsWith(window.location.origin));
        active?.postMessage({ type: 'cache-urls', urls });
    };
    register().catch(() => {
        // 登録できなくても、通信できる間は通常どおり使える
    });
}
