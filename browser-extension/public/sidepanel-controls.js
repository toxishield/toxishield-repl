if (!window.__toxishieldSidepanelControlsInitialized__) {
	window.__toxishieldSidepanelControlsInitialized__ = true
	;(function () {
	const BACKEND_BASE_URL = 'http://localhost:3000'
	const STORAGE_KEYS = ['selectedModelId', 'selectedModelProvider']
	const DEFAULT_MODELS = [
		{ id: 'gpt-4o', label: 'gpt-4o (OpenAI)', provider: 'openai' },
		{ id: 'gpt-4o-mini', label: 'gpt-4o-mini (OpenAI)', provider: 'openai' },
	]

	let modelsPromise = null

	const storageGet = keys =>
		new Promise(resolve => chrome.storage.sync.get(keys, resolve))

	const storageSet = values =>
		new Promise(resolve => chrome.storage.sync.set(values, resolve))

	const normalizeModels = models => {
		const entries = Array.isArray(models) ? models : []
		const normalized = entries
			.map(model => {
				if (typeof model === 'string') {
					return {
						id: model,
						label: `${model} (Local)`,
						provider: 'ollama',
					}
				}

				const id = model?.id || model?.name
				if (!id) {
					return null
				}

				const provider = model?.provider === 'openai' ? 'openai' : 'ollama'
				return {
					id,
					label:
						model?.label ||
						`${id} (${provider === 'openai' ? 'OpenAI' : 'Local'})`,
					provider,
				}
			})
			.filter(Boolean)

		const seen = new Set()
		return normalized.filter(model => {
			const key = `${model.provider}:${model.id}`
			if (seen.has(key)) {
				return false
			}
			seen.add(key)
			return true
		})
	}

	const fetchModels = async () => {
		if (!modelsPromise) {
			modelsPromise = fetch(`${BACKEND_BASE_URL}/inference/models`)
				.then(async response => {
					if (!response.ok) {
						throw new Error(`Failed to load models: ${response.status}`)
					}
					const payload = await response.json()
					const models = normalizeModels(payload.models)
					return models.length ? models : DEFAULT_MODELS
				})
				.catch(error => {
					console.error('Failed to fetch available models', error)
					return DEFAULT_MODELS
				})
		}

		return modelsPromise
	}

	const ensureStyles = () => {
		if (document.getElementById('toxishield-model-selector-styles')) {
			return
		}

		const style = document.createElement('style')
		style.id = 'toxishield-model-selector-styles'
		style.textContent = `
			.toxishield-model-selector {
				margin-bottom: 16px;
				padding-bottom: 16px;
				border-bottom: 1px solid #eaeaea;
			}

			.toxishield-model-selector__wrapper {
				display: flex;
				flex-direction: column;
				align-items: flex-start;
				width: 100%;
				max-width: 300px;
				margin: 0 auto;
			}

			.toxishield-model-selector__label {
				font-size: 0.95em;
				color: #666;
				margin-bottom: 8px;
			}

			.toxishield-model-selector__select {
				width: 100%;
				padding: 10px 12px;
				border: 1px solid #ccc;
				border-radius: 5px;
				background-color: #f8f9fa;
				font-size: 1em;
				color: #333;
			}
		`
		document.head.appendChild(style)
	}

	const ensureControl = () => {
		const deviceIdContainer = document.querySelector('.device-id-container')
		if (!deviceIdContainer || !deviceIdContainer.parentNode) {
			return null
		}

		let container = document.querySelector('[data-toxishield-model-selector]')
		if (!container) {
			container = document.createElement('div')
			container.className = 'toxishield-model-selector'
			container.setAttribute('data-toxishield-model-selector', 'true')
			container.innerHTML = `
				<div class="toxishield-model-selector__wrapper">
					<label
						class="toxishield-model-selector__label"
						for="toxishield-model-selector"
					>
						Response Model
					</label>
					<select
						class="toxishield-model-selector__select"
						id="toxishield-model-selector"
					>
						<option>Loading models...</option>
					</select>
				</div>
			`
			deviceIdContainer.parentNode.insertBefore(container, deviceIdContainer)
		}

		return container
	}

	const renderModels = async () => {
		ensureStyles()
		const container = ensureControl()
		if (!container) {
			return
		}

		const select = container.querySelector('#toxishield-model-selector')
		if (!select || select.dataset.initialized === 'true') {
			return
		}

		select.dataset.initialized = 'true'
		select.disabled = true

		const [models, storedSelection] = await Promise.all([
			fetchModels(),
			storageGet(STORAGE_KEYS),
		])

		const selectedModel =
			models.find(
				model =>
					model.id === storedSelection.selectedModelId &&
					model.provider === storedSelection.selectedModelProvider
			) ||
			models[0] ||
			DEFAULT_MODELS[1]

		select.innerHTML = ''
		models.forEach(model => {
			const option = document.createElement('option')
			option.value = `${model.provider}:${model.id}`
			option.textContent = model.label
			select.appendChild(option)
		})

		select.value = `${selectedModel.provider}:${selectedModel.id}`
		select.disabled = false

		await storageSet({
			selectedModelId: selectedModel.id,
			selectedModelProvider: selectedModel.provider,
		})

		select.addEventListener('change', async event => {
			const [provider, ...idParts] = event.target.value.split(':')
			const id = idParts.join(':')
			await storageSet({
				selectedModelId: id,
				selectedModelProvider: provider,
			})
		})
	}

	const observer = new MutationObserver(() => {
		if (document.querySelector('[data-toxishield-model-selector]')) {
			observer.disconnect()
			return
		}
		renderModels()
			.then(() => {
				if (document.querySelector('[data-toxishield-model-selector]')) {
					observer.disconnect()
				}
			})
			.catch(error => {
				console.error('Failed to render model selector', error)
			})
	})

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', () => {
			renderModels().catch(error => {
				console.error('Failed to render model selector', error)
			})
			observer.observe(document.body, { childList: true, subtree: true })
		})
	} else {
		renderModels().catch(error => {
			console.error('Failed to render model selector', error)
		})
		observer.observe(document.body, { childList: true, subtree: true })
	}
	})()
}
