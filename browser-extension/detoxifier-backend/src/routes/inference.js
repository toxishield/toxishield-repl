const express = require('express')
const {
	CLASSIFICATION_MODEL,
	OPENAI_MODELS,
	getModels,
	llmClassify,
	ollamaInference,
	llmInference,
} = require('../utils/inference')
const logger = require('../utils/logger')
const validateRequest = require('../middleware/validateRequest')
const { openAICompleteSchema } = require('../validators/inferenceValidator')
// const reviewLogQuery = require('../queries/reviewLogQuery')

const router = express.Router()

const formatClassificationResponse = response => {
	const categories = Array.isArray(response?.categories)
		? response.categories.filter(Boolean)
		: []
	const rationale = response?.rationale?.trim()

	return {
		model: CLASSIFICATION_MODEL,
		categories,
		rationale:
			rationale ||
			(categories.length ? `Classified as ${categories.join(', ')}` : ''),
	}
}

const formatInferenceResponse = (response, text) => {
	if (response && response.rationale && response.rephrased_comment) {
		return {
			rephrased_comment: response.rephrased_comment,
			rationale: response.rationale,
		}
	}

	if (!response || !response.rephrased_comment || !response.rationale) {
		if (response?.output_message && response?.rationale) {
			return {
				rephrased_comment: response.output_message,
				rationale: response.rationale,
			}
		}
		if (response?.output_message && !response?.rationale) {
			return {
				rephrased_comment: response.output_message,
				rationale: 'Unable to detoxify comment',
			}
		}
		if (response?.rephrased_comment && !response?.rationale) {
			return {
				rephrased_comment: response.rephrased_comment,
				rationale: 'Unable to detoxify comment',
			}
		}
		if (response?.rationale) {
			return {
				rephrased_comment: text,
				rationale: response.rationale,
			}
		}
	}

	return {
		rephrased_comment: text,
		rationale: 'Unable to detoxify comment',
	}
}

router.get('/models', async (req, res) => {
	try {
		const models = await getModels()
		res.json({ models })
	} catch (error) {
		logger.error('Error fetching models:', error)
		res.status(500).json({ models: [] })
	}
})

router.post(
	'/classify/llm',
	validateRequest(openAICompleteSchema),
	async (req, res) => {
		const { text, device_id, textarea_id } = req.body

		try {
			logger.info(`Classification request received [${device_id}]: ${text}`)
			const response = await llmClassify(text, {
				device_id,
				textarea_id,
			})

			res.json(formatClassificationResponse(response))
		} catch (error) {
			logger.error('Error in OpenAI classification:', error)
			res.status(500).json(formatClassificationResponse(null))
		}
	}
)

// Helper function to determine the inference function
// const getInferenceFunction = (model, newDevice) => {
// 	if (newDevice) {
// 		return model !== 'ft:gpt-4o-mini-2024-07-18'
// 			? llmInference
// 			: ollamaInference
// 	} else {
// 		return model === 'ft:gpt-4o-mini-2024-07-18'
// 			? llmInference
// 			: ollamaInference
// 	}
// }

// OpenAI model route
router.post('/llm', validateRequest(openAICompleteSchema), async (req, res) => {
	const { text, device_id, textarea_id, toxicity_score, model } = req.body
	try {
		logger.info(`API request received [${device_id}]: ${text}`)
		const selectedModel = OPENAI_MODELS.includes(model) ? model : 'gpt-4o-mini'

		//select model to infer from
		// let oldLog = await reviewLogQuery.findByDevice(device_id)
		// let newDevice = false
		// if (!oldLog) {
		// 	logger.info(`No previous log found for device: ${device_id}`)
		// 	newDevice = true
		// 	oldLog = await reviewLogQuery.findOneLatest(device_id)
		// }
		// logger.info(`Fetched prev log [${oldLog?.review_log_id}]: ${oldLog?.model}`)

		// Comment out Llama model for now
		// const inferenceFunction = getInferenceFunction(oldLog?.model, newDevice)
		// const response = await inferenceFunction(text, {
		const response = await llmInference(text, {
			device_id,
			textarea_id,
			model: selectedModel,
			toxicity_score,
		})
		res.json(formatInferenceResponse(response, text))
	} catch (error) {
		logger.error('Error in OpenAI completion:', error)
		res.status(500).json({
			rephrased_comment: text,
			rationale: 'Unable to detoxify comment',
		})
	}
})

// Detoxification model route
router.post('/detoxify', validateRequest(openAICompleteSchema), async (req, res) => {
	const { text, device_id, textarea_id, toxicity_score, model } = req.body
	try {
		logger.info(`API request received: ${text}, ${device_id}, ${textarea_id}`)
		const response = await ollamaInference(text, {
			device_id,
			textarea_id,
			model,
			toxicity_score: toxicity_score || [],
		})

		logger.info(
			`Ollama inference response received ${JSON.stringify(response)}`,
			{ response }
		)
		res.json(formatInferenceResponse(response, text))
	} catch (error) {
		logger.error('Error in detoxification:', error)
		res.status(500).json({ error: error.message })
	}
})

module.exports = router
