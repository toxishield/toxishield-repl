const express = require('express')
const { ollamaInference, llmInference } = require('../utils/inference')
const logger = require('../utils/logger')
const validateRequest = require('../middleware/validateRequest')
const { openAICompleteSchema } = require('../validators/inferenceValidator')
// const reviewLogQuery = require('../queries/reviewLogQuery')

const router = express.Router()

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
	const { text, device_id, textarea_id, toxicity_score } = req.body
	try {
		logger.info(`API request received [${device_id}]: ${text}`)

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
			toxicity_score,
		})

		if (response && response.rationale && response.rephrased_comment) {
			return res.json(response)
		}
		// check if response structure is valid
		if (!response || !response.rephrased_comment || !response.rationale) {
			if (response.output_message && response.rationale) {
				return res.status(200).json({
					rephrased_comment: response.output_message,
					rationale: response.rationale,
				})
			} else if (response.output_message && !response.rationale) {
				return res.status(200).json({
					rephrased_comment: response.output_message,
					rationale: 'Unable to detoxify comment',
				})
			} else if (response.rephrased_comment && !response.rationale) {
				return res.status(200).json({
					rephrased_comment: response.rephrased_comment,
					rationale: 'Unable to detoxify comment',
				})
			} else if (response.rationale) {
				return res.status(200).json({
					rephrased_comment: text,
					rationale: response.rationale,
				})
			}

			return res.status(200).json({
				rephrased_comment: text,
				rationale: 'Unable to detoxify comment',
			})
		}

		res.json(response)
	} catch (error) {
		logger.error('Error in OpenAI completion:', error)
		res.status(500).json({
			rephrased_comment: text,
			rationale: 'Unable to detoxify comment',
		})
	}
})

// Detoxification model route
router.post('/detoxify', async (req, res) => {
	const { text, device_id, textarea_id } = req.body
	try {
		logger.info(`API request received: ${text}, ${device_id}, ${textarea_id}`)
		const response = await ollamaInference(text, {
			device_id,
			textarea_id,
			toxicity_score: [],
		})

		logger.info(
			`Ollama inference response received ${JSON.stringify(response)}`,
			{ response }
		)
		if (!response) {
			return res.status(200).json({
				rephrased_comment: text,
				rationale: 'Unable to detoxify comment',
			})
		}

		res.json(response)
	} catch (error) {
		logger.error('Error in detoxification:', error)
		res.status(500).json({ error: error.message })
	}
})

module.exports = router
