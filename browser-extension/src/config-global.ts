export const ENV = import.meta.env.VITE_NODE_ENV ?? 'dev'
export const HOST_API = import.meta.env.VITE_HOST_API
export const ASSETS_API = import.meta.env.VITE_ASSETS_API

export const openai = {
	baseUrl: import.meta.env.VITE_OPENAI_BASE_URL,
	apiKey: import.meta.env.VITE_OPENAI_API_KEY,
}
