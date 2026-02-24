const express = require('express')
const router = express.Router()
const reviewLogQuery = require('../queries/reviewLogQuery')
const validateRequest = require('../middleware/validateRequest')
const {
	reviewLogSchema,
	feedbackSchema,
	ratingSchema,
} = require('../validators/reviewLogValidator')
const logger = require('../utils/logger')

/**
 * Create a new ReviewLog entry
 * @route POST /logs
 * @param {object} req.body - The ReviewLog data
 * @param {string} req.body.review - The review text
 * @param {string} [req.body.pull_request_comment_id] - The pull request comment ID
 * @param {string} [req.body.device_id] - The device ID
 * @param {string} [req.body.textarea_id] - The textarea ID
 * @param {string} req.body.model - The model used
 * @param {object} [req.body.model_config_full] - Full model configuration
 * @param {object} [req.body.response_format] - Response format
 * @param {number} [req.body.run_duration_secs] - Run duration in seconds
 * @param {object} [req.body.response_full] - Full response
 * @param {string} [req.body.response_finish_reason] - Response finish reason
 * @param {object} [req.body.response_content] - Response content
 * @param {object} [req.body.response_usage] - Response usage
 * @param {string} [req.body.response_model] - Response model
 * @param {number} [req.body.rephrasing_score] - Rephrasing score
 * @param {number} [req.body.reasoning_score] - Reasoning score
 * @param {string} [req.body.feedback] - Feedback
 * @param {object} [req.body.metadata] - Additional metadata
 * @param {object} [req.body.errors] - Any errors
 * @returns {object} 201 - Created ReviewLog
 * @throws {Error} 400 - Bad request
 * @throws {Error} 500 - Server error
 *
 * @example
 * POST /logs
 * {
 *   "review": "This is a sample review",
 *   "pull_request_comment_id": "123456",
 *   "device_id": "device_123",
 *   "textarea_id": "textarea_456",
 *   "rephrasing_score": 0.8,
 *   "reasoning_score": 0.9,
 *   "feedback": "Great suggestion!",
 *   "metadata": { "key": "value" },
 *   "errors": { "error_code": "E001" }
 * }
 */
router.post('/', validateRequest(reviewLogSchema), async (req, res, next) => {
	try {
		const reviewLog = await reviewLogQuery.create(req.body)
		res.status(201).json(reviewLog)
	} catch (error) {
		next(error)
	}
})

// router.get('/', async (req, res, next) => {
// 	try {
// 		const reviewLogs = await reviewLogQuery.findAll()
// 		res.json(reviewLogs)
// 	} catch (error) {
// 		next(error)
// 	}
// })

// router.get('/:id', async (req, res, next) => {
// 	try {
// 		const reviewLog = await reviewLogQuery.findById(req.params.id)
// 		if (reviewLog) {
// 			res.json(reviewLog)
// 		} else {
// 			res.status(404).json({ error: 'ReviewLog not found' })
// 		}
// 	} catch (error) {
// 		next(error)
// 	}
// })

router.post(
	'/feedback',
	validateRequest(feedbackSchema),
	async (req, res, next) => {
		const data = req.body
		try {
			const reviewLog = await reviewLogQuery.findByDeviceAndTextarea(
				data.device_id,
				data.textarea_id
			)
			if (reviewLog) {
				await reviewLog.update({
					pull_request_comment_id: data.url,
				})
				await reviewLog.save()
				res.json(reviewLog)
			} else {
				logger.error(
					`Cound not find review logs for Device:[${data.device_id}]-${data.textarea_id}`
				)
				res.status(404).json({ error: 'ReviewLog not found' })
			}
		} catch (error) {
			console.log(error)
			next(error)
		}
	}
)

router.post(
	'/rating',
	validateRequest(ratingSchema),
	async (req, res, next) => {
		const data = req.body
		const { rephrasing_score, reasoning_score, is_suggestion_accepted } = data
		try {
			const reviewLog = await reviewLogQuery.findByDeviceAndTextarea(
				data.device_id,
				data.textarea_id
			)
			if (reviewLog) {
				await reviewLog.update({
					rephrasing_score,
					reasoning_score,
					is_suggestion_accepted: is_suggestion_accepted
						? is_suggestion_accepted
						: false,
				})
				await reviewLog.save()
				res.json(reviewLog)
			} else {
				logger.error(
					`Could not find review logs for Device:[${data.device_id}]-${data.textarea_id}`
				)
				res.status(404).json({ error: 'ReviewLog not found' })
			}
		} catch (error) {
			console.log(error)
			next(error)
		}
	}
)

router.post('/accepted', async (req, res, next) => {
	const data = req.body
	try {
		const reviewLog = await reviewLogQuery.findByDeviceAndTextarea(
			data.device_id,
			data.textarea_id
		)
		if (reviewLog) {
			await reviewLog.update({
				is_suggestion_accepted: true,
			})
			await reviewLog.save()
			res.json(reviewLog)
		} else {
			logger.error(
				`Could not find review logs for Device:[${data.device_id}]-${data.textarea_id}`
			)
			res.status(404).json({ error: 'ReviewLog not found' })
		}
	} catch (error) {
		console.log(error)
		next(error)
	}
})

// router.put('/:id', validateRequest(reviewLogSchema), async (req, res, next) => {
// 	try {
// 		const reviewLog = await reviewLogQuery.update(req.params.id, req.body)
// 		if (reviewLog) {
// 			res.json(reviewLog)
// 		} else {
// 			res.status(404).json({ error: 'ReviewLog not found' })
// 		}
// 	} catch (error) {
// 		next(error)
// 	}
// })

// router.delete('/:id', async (req, res, next) => {
// 	try {
// 		const deleted = await reviewLogQuery.delete(req.params.id)
// 		if (deleted) {
// 			res.status(204).end()
// 		} else {
// 			res.status(404).json({ error: 'ReviewLog not found' })
// 		}
// 	} catch (error) {
// 		next(error)
// 	}
// })

module.exports = router
