export {}

declare global {
	interface Window {
		__myMutationObserver__?: MutationObserver
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		toxicity?: any
	}
}
