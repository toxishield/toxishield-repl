;(function () {
	const BACKEND_BASE_URL = 'http://localhost:3000'
	const MODEL_STORAGE_KEYS = ['selectedModelId', 'selectedModelProvider']
	const CLASSIFICATION_STORAGE_KEYS = [
		'classificationText',
		'classificationCategories',
		'classificationRationale',
	]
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
		if (document.getElementById('toxishield-sidepanel-controls-styles')) {
			return
		}

		const style = document.createElement('style')
		style.id = 'toxishield-sidepanel-controls-styles'
		style.textContent = `
			.toxishield-panel-section {
				margin-bottom: 16px;
				padding-bottom: 16px;
				border-bottom: 1px solid #eaeaea;
			}

			.toxishield-panel-wrapper {
				display: flex;
				flex-direction: column;
				align-items: flex-start;
				width: 100%;
				max-width: 300px;
				margin: 0 auto;
			}

			.toxishield-panel-label {
				font-size: 0.95em;
				color: #666;
				margin-bottom: 8px;
			}

			.toxishield-panel-select {
				width: 100%;
				padding: 10px 12px;
				border: 1px solid #ccc;
				border-radius: 5px;
				background-color: #f8f9fa;
				font-size: 1em;
				color: #333;
			}

			.toxishield-classification-card {
				width: 100%;
				padding: 12px;
				border: 1px solid #e5e7eb;
				border-radius: 8px;
				background-color: #f8fafc;
				box-sizing: border-box;
			}

			.toxishield-classification-text {
				margin: 0 0 10px;
				font-size: 0.9em;
				color: #374151;
				word-break: break-word;
			}

			.toxishield-classification-empty {
				margin: 0;
				font-size: 0.9em;
				color: #6b7280;
			}

			.toxishield-classification-chips {
				display: flex;
				flex-wrap: wrap;
				gap: 8px;
				margin-bottom: 10px;
			}

			.toxishield-classification-chip {
				padding: 4px 8px;
				border-radius: 999px;
				background-color: #111827;
				color: #ffffff;
				font-size: 0.8em;
				line-height: 1.2;
			}

			.toxishield-classification-rationale {
				margin: 0;
				font-size: 0.88em;
				color: #4b5563;
			}
		`
		document.head.appendChild(style)
	}

	const getDeviceIdContainer = () =>
		document.querySelector('.device-id-container')

	const ensureClassificationControl = () => {
		const deviceIdContainer = getDeviceIdContainer()
		if (!deviceIdContainer || !deviceIdContainer.parentNode) {
			return null
		}

		let container = document.querySelector(
			'[data-toxishield-classification-panel]'
		)
		if (!container) {
			container = document.createElement('div')
			container.className = 'toxishield-panel-section'
			container.setAttribute('data-toxishield-classification-panel', 'true')
			deviceIdContainer.parentNode.insertBefore(container, deviceIdContainer)
		}

		return container
	}

	const ensureModelControl = () => {
		const deviceIdContainer = getDeviceIdContainer()
		if (!deviceIdContainer || !deviceIdContainer.parentNode) {
			return null
		}

		let container = document.querySelector('[data-toxishield-model-selector]')
		if (!container) {
			container = document.createElement('div')
			container.className = 'toxishield-panel-section'
			container.setAttribute('data-toxishield-model-selector', 'true')
			container.innerHTML = `
				<div class="toxishield-panel-wrapper">
					<label
						class="toxishield-panel-label"
						for="toxishield-model-selector"
					>
						Response Model
					</label>
					<select
						class="toxishield-panel-select"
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

	const renderClassification = async () => {
		ensureStyles()
		const container = ensureClassificationControl()
		if (!container) {
			return
		}

		const { classificationText, classificationCategories, classificationRationale } =
			await storageGet(CLASSIFICATION_STORAGE_KEYS)

		const categories = Array.isArray(classificationCategories)
			? classificationCategories.filter(Boolean)
			: []

		container.innerHTML = `
			<div class="toxishield-panel-wrapper">
				<label class="toxishield-panel-label">Latest Classification</label>
				<div class="toxishield-classification-card">
					${
						classificationText || categories.length || classificationRationale
							? ''
							: '<p class="toxishield-classification-empty">No comment has been classified yet.</p>'
					}
				</div>
			</div>
		`

		if (!classificationText && !categories.length && !classificationRationale) {
			return
		}

		const card = container.querySelector('.toxishield-classification-card')
		if (!card) {
			return
		}

		if (classificationText) {
			const textElement = document.createElement('p')
			textElement.className = 'toxishield-classification-text'
			textElement.textContent = classificationText
			card.appendChild(textElement)
		}

		if (categories.length) {
			const chips = document.createElement('div')
			chips.className = 'toxishield-classification-chips'
			categories.forEach(category => {
				const chip = document.createElement('span')
				chip.className = 'toxishield-classification-chip'
				chip.textContent = category
				chips.appendChild(chip)
			})
			card.appendChild(chips)
		}

		if (classificationRationale) {
			const rationale = document.createElement('p')
			rationale.className = 'toxishield-classification-rationale'
			rationale.textContent = classificationRationale
			card.appendChild(rationale)
		}
	}

	const renderModels = async () => {
		ensureStyles()
		const container = ensureModelControl()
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
			storageGet(MODEL_STORAGE_KEYS),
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

	const renderAll = () => {
		renderClassification().catch(error => {
			console.error('Failed to render classification panel', error)
		})
		renderModels().catch(error => {
			console.error('Failed to render model selector', error)
		})
	}

	const observer = new MutationObserver(() => {
		renderAll()
	})

	chrome.storage.onChanged.addListener((changes, areaName) => {
		if (areaName !== 'sync') {
			return
		}

		if (
			changes.selectedModelId ||
			changes.selectedModelProvider ||
			changes.classificationText ||
			changes.classificationCategories ||
			changes.classificationRationale
		) {
			renderAll()
		}
	})

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', () => {
			renderAll()
			observer.observe(document.body, { childList: true, subtree: true })
		})
	} else {
		renderAll()
		observer.observe(document.body, { childList: true, subtree: true })
	}
})()
