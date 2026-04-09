const axios = require('axios')
const config = require('../config/app')
const logger = require('./logger')
const reviewLogQuery = require('../queries/reviewLogQuery')
const { prompt: classificationPrompt } = require('../prompts/classify')

const baseUrl = config.openai.baseUrl
const openRouterBaseUrl = config.openrouter.baseUrl
const ollamaBaseUrl = process.env.OLLAMA_BASE_URL || 'http://ollama:11434'
const apiKey = config.openai.apiKey
const openRouterApiKey = config.openrouter.apiKey
const DEFAULT_OLLAMA_MODEL =
	process.env.OLLAMA_MODEL ||
	'hf.co/showvikdbz/llama-3.2-3b-teacher-4o-05-13-gguf:Q8_0'
const DEFAULT_OPENAI_MODEL = config.openai.model || 'gpt-4o-mini'
const OPENAI_MODELS = ['gpt-4o', 'gpt-4o-mini']
const CLASSIFICATION_MODEL = 'anthropic/claude-3.5-sonnet'

const normalizeAvailableModels = models => {
	const seen = new Set()
	return models.filter(model => {
		const key = `${model.provider}:${model.id}`
		if (seen.has(key)) {
			return false
		}
		seen.add(key)
		return true
	})
}

const getOpenaiEmbeddings = async text => {
	try {
		const res = await axios.post(
			`${baseUrl}/v1/embeddings`,
			{
				input: text,
				model: 'text-embedding-3-small',
			},
			{
				headers: {
					'Content-Type': 'application/json',
					Authorization: `Bearer ${apiKey}`,
				},
			}
		)
		return res.data
	} catch (error) {
		console.log(error)
		return null
	}
}

const openaiPrompt = text => [
	{
		type: 'system',
		content: `
		You are an expert open-source repository maintainer. You help identify whether a given code-review comment is toxic or not. If you find any toxicity you also help rephrase the given code-review comment to remove any TOXICITY, without changing the meaning of the code change suggestions. For the code-review comment that is toxic, please rephrase it to make it professional & non-toxic, and give a reasoning/rationale (in less than 15 words) for the rephrased comment. - DO NOT alter any code segments, code suggestions or any reference to the code.  - Only alter the tone of the comment to make it professional & non-toxic, and paste in the code portions exactly as it is. - DO NOT rephrase if the comment is not toxic. Finally, please also give the comment a toxicity score between 1 to 10 (10 being the most toxic). - Please return a valid Json with the following keys: rephrased_comment: string, rationale: string. Code Review Comment:
		`,
	},
	{
		type: 'user',
		content: text,
	},
]

async function chatCompletion(text) {
	try {
		const response = await axios.post(
			`${baseUrl}/v1/chat/completions`,
			{
				// model: 'gpt-4-0613',
				model:
					'ft:gpt-4o-mini-2024-07-18:YOUR_ORG:toxishield-rephraser:YOUR_JOB_ID',
				response_format: { type: 'json_object' },
				messages: openaiPrompt(text),
				temperature: 0,
			},
			{
				headers: {
					'Content-Type': 'application/json',
					Authorization: `Bearer ${apiKey}`,
				},
			}
		)

		return response.data
	} catch (error) {
		logger.error('Error in chatCompletion', { error })
		console.log(error)
		return null
	}
}

const prompt =
	text => `You are an expert open-source repository maintainer. You help identify whether a given code-review comment is toxic or not. If you find any toxicity you also help rephrase the given code-review comment to remove any TOXICITY, without changing the meaning of the code change suggestions. For the code-review comment that is toxic, please rephrase it to make it professional & non-toxic, and give a reasoning/rationale for the rephrased comment. - DO NOT alter any code segments, code suggestions or any reference to the code.  - Only alter the tone of the comment to make it professional & non-toxic, and paste in the code portions exactly as it is. - DO NOT rephrase if the comment is not toxic - Please return a valid Json with the following keys: rephrased_comment: string, rationale: string. Code Review Comment:\n
	${text}`

async function getModels() {
	const openaiModels = OPENAI_MODELS.map(model => ({
		id: model,
		label: `${model} (OpenAI)`,
		provider: 'openai',
	}))

	try {
		const { data } = await axios.get(`${ollamaBaseUrl}/api/tags`, {
			timeout: 5000,
		})
		const ollamaModels = (data.models || []).map(model => ({
			id: model.name,
			label: `${model.name} (Local)`,
			provider: 'ollama',
		}))

		return normalizeAvailableModels([...ollamaModels, ...openaiModels])
	} catch (error) {
		logger.error('Error fetching Ollama models', { error })
		return openaiModels
	}
}

async function ollamaInference(text, metadata) {
	try {
		const model = metadata.model || DEFAULT_OLLAMA_MODEL
		logger.info(`Detoxifying [${metadata.device_id}]:[${model}] ${text}`)

		// 'gemma-2B-ft:latest'
		const start = performance.now()
		const { data } = await axios.post(`${ollamaBaseUrl}/api/generate`, {
			// model: 'gemma-2B-ft',
			model: model,
			prompt: prompt(text),
			format: 'json',
			stream: false,
		})
		const end = performance.now()
		const duration = (end - start) / 1000

		logger.info(`API response received: ${JSON.stringify(data)}`, { data })

		await reviewLogQuery.create({
			review: text,
			device_id: metadata.device_id,
			textarea_id: metadata.textarea_id,
			toxicity_score: metadata.toxicity_score,
			model: model,
			model_config_full: {
				model: model,
				format: 'json',
				stream: false,
			},
			response_full: data,
			response_content: data.response,
			response_finish_reason: data.done_reason,
			response_model: data.model,
			response_format: { format: 'json' },
			response_usage: {
				total_duration: data?.total_duration,
				load_duration: data?.load_duration,
				prompt_eval_count: data?.prompt_eval_count,
				prompt_eval_duration: data?.prompt_eval_duration,
				eval_count: data?.eval_count,
				eval_duration: data?.eval_duration,
				prompt_tokens: data?.prompt_eval_count,
				completion_tokens: data?.eval_count,
				total_tokens: data?.prompt_eval_count + data?.eval_count,
			},
			run_duration_secs: duration,
		})

		// Processing response data
		if (!data || !data.response || data.response.length === 0) {
			logger.error('Invalid response from Model:', data)
			return null
		}

		let parsedContent
		try {
			parsedContent = JSON.parse(data.response)
		} catch (error) {
			logger.error('Error parsing Ollama response:', error)
			throw new Error('Invalid JSON response from Model')
		}

		return parsedContent
	} catch (error) {
		logger.error('Error in ollamaInference', { error })
		console.error(error)
		return null
	}
}

async function llmInference(text, metadata) {
	const model = metadata.model || DEFAULT_OPENAI_MODEL
	logger.info(`Detoxifying [${metadata.device_id}]:[${model}] ${text}`)
	const options = {
		method: 'POST',
		url: `${baseUrl}/v1/chat/completions`,
		headers: {
			'Content-Type': 'application/json',
			Authorization: `Bearer ${apiKey}`,
		},
		data: {
			model,
			response_format: { type: 'json_object' },
			messages: [
				{
					role: 'system',
					content: `You are ToxiShield, an extremely friendly code review translator who makes toxic comments polite while preserving meaning. Think step by step and rephrase the given comment based on the Instructions:\n- Analyze the comment to understand all possible rationale why it may be toxic.\n- Rephrase to make the comment professional & non-toxic, with a summarized rationale (under 15 words)\n- DO NOT alter any code segments, suggestions or references to the code.\n- Skip rephrasing if the comment isn't toxic.\n- Finally, return a valid Json with the following keys:'rephrased_comment': string,'rationale': string`,
				},
				{
					role: 'user',
					content: text,
				},
			],
			temperature: 0,
		},
	}

	try {
		const start = performance.now()
		const { data } = await axios.request(options)
		const end = performance.now()
		const duration = (end - start) / 1000
		logger.info(`API response received: ${JSON.stringify(data)}`, { data })

		await reviewLogQuery.create({
			review: text,
			device_id: metadata.device_id,
			textarea_id: metadata.textarea_id,
			toxicity_score: metadata.toxicity_score,
			model: model,
			model_config_full: {
				response_format: { type: 'json_object' },
				temperature: 0,
			},
			response_full: data,
			response_format: { type: 'json_object' },
			response_content: data.choices[0].message.content,
			response_finish_reason: data.choices[0].finish_reason,
			response_model: data.model,
			response_usage: data.usage,
			run_duration_secs: duration,
		})

		if (!data || !data.choices || data.choices.length === 0) {
			logger.error('Invalid response from Model:', data)
			return null
		}

		let parsedContent
		try {
			parsedContent = JSON.parse(data.choices[0].message.content)
		} catch (error) {
			logger.error('Error parsing OpenAI response:', error)
			throw new Error('Invalid JSON response from Model')
		}

		return parsedContent
	} catch (error) {
		console.error(error)
		return null
	}
}

const CLASSIFICATION_CATEGORIES = [
	'None: Is not toxic',
	'Profanity',
	'Trolling',
	'Insult',
	'Self deprecation',
	'Others',
	'Entitlement',
	'Identity attack',
	'Threats',
	'Obscenity',
	'Flirtation',
	'Arrogance',
]

const normalizeClassificationContent = content => {
	if (typeof content === 'string') {
		return content.trim()
	}

	if (Array.isArray(content)) {
		return content
			.map(item => {
				if (typeof item === 'string') {
					return item
				}

				if (typeof item?.text === 'string') {
					return item.text
				}

				if (typeof item?.content === 'string') {
					return item.content
				}

				return ''
			})
			.join('\n')
			.trim()
	}

	return ''
}

const stripCodeFences = content =>
	content.replace(/^```(?:xml)?\s*/i, '').replace(/\s*```$/i, '').trim()

const extractXmlTag = (content, tagName) => {
	const match = content.match(
		new RegExp(
			`<${tagName}(?:\\s+[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`,
			'i'
		)
	)
	return match ? match[1].trim() : ''
}

const extractLabeledSection = (content, label) => {
	const match = content.match(
		new RegExp(`${label}\\s*:\\s*([\\s\\S]*?)(?:\\n[A-Za-z ][A-Za-z ]*:\\s|$)`, 'i')
	)
	return match ? match[1].trim() : ''
}

const normalizeCategory = category => {
	const normalized = category.replace(/^[-*]\s*/, '').trim()
	const matchedCategory = CLASSIFICATION_CATEGORIES.find(
		validCategory => validCategory.toLowerCase() === normalized.toLowerCase()
	)
	return matchedCategory || normalized
}

const parseCategories = categoriesContent => {
	if (!categoriesContent) {
		return []
	}

	return categoriesContent
		.split(/,|\n/)
		.map(normalizeCategory)
		.filter(Boolean)
}

const inferCategoriesFromText = content => {
	const normalizedContent = content.replace(/\s+/g, ' ').trim()
	const matchedCategories = CLASSIFICATION_CATEGORIES.filter(category =>
		normalizedContent.toLowerCase().includes(category.toLowerCase())
	)

	return matchedCategories.length ? matchedCategories : []
}

const parseClassificationResponse = rawContent => {
	const content = stripCodeFences(normalizeClassificationContent(rawContent))
	const categoriesContent =
		extractXmlTag(content, 'categories') ||
		extractLabeledSection(content, 'categories')
	const rationale =
		extractXmlTag(content, 'rationale') ||
		extractLabeledSection(content, 'rationale')
	const categories =
		parseCategories(categoriesContent) || inferCategoriesFromText(content)

	return {
		categories: categories.length ? categories : inferCategoriesFromText(content),
		rationale,
	}
}

async function llmClassify(text, metadata = {}) {
	logger.info(
		`Classifying [${metadata.device_id || 'unknown-device'}]:[${CLASSIFICATION_MODEL}] ${text}`
	)

	try {
		const { data } = await axios.post(
			`${openRouterBaseUrl}/chat/completions`,
			{
				model: CLASSIFICATION_MODEL,
				messages: classificationPrompt(text),
				temperature: 0,
			},
			{
				headers: {
					'Content-Type': 'application/json',
					Authorization: `Bearer ${openRouterApiKey}`,
					'HTTP-Referer': 'http://localhost:3000',
					'X-Title': 'ToxiShield',
				},
			}
		)

		const content = data?.choices?.[0]?.message?.content

		if (!data?.choices?.length || !content) {
			logger.error('Invalid response from classification model:', data)
			return {
				categories: [],
				rationale: '',
			}
		}

		const parsedResponse = parseClassificationResponse(content)

		if (!parsedResponse.categories.length && !parsedResponse.rationale) {
			logger.error('Unable to parse classification model response:', {
				content,
			})
			return {
				categories: [],
				rationale: '',
			}
		}

		return parsedResponse
	} catch (error) {
		logger.error('Error in llmClassify', { error })
		return {
			categories: [],
			rationale: '',
		}
	}
}

module.exports = {
	CLASSIFICATION_MODEL,
	OPENAI_MODELS,
	getOpenaiEmbeddings,
	chatCompletion,
	getModels,
	llmClassify,
	ollamaInference,
	llmInference,
}
