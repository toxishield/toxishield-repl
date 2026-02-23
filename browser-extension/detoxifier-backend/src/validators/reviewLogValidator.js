const Joi = require('joi')

const reviewLogSchema = Joi.object({
	review: Joi.string().required(),
	pull_request_comment_id: Joi.string().allow(null),
	device_id: Joi.string().allow(null),
	textarea_id: Joi.string().allow(null),
	toxicity_score: Joi.array()
		.items(
			Joi.array().ordered(
				Joi.string().required(),
				Joi.number().min(0).max(100).required()
			)
		)
		.allow(null),
	model: Joi.string().required(),
	model_config_full: Joi.object().allow(null),
	response_format: Joi.object().allow(null),
	run_duration_secs: Joi.number().allow(null),
	response_full: Joi.object().allow(null),
	response_finish_reason: Joi.string().allow(null),
	response_content: Joi.object().allow(null),
	response_usage: Joi.object().allow(null),
	response_model: Joi.string().allow(null),
	rephrasing_score: Joi.number().default(0).allow(null),
	reasoning_score: Joi.number().default(0).allow(null),
	is_suggestion_accepted: Joi.boolean().default(false).allow(null),
	feedback: Joi.string().allow(null),
	metadata: Joi.object().allow(null),
	errors: Joi.object().allow(null),
})

const feedbackSchema = Joi.object({
	device_id: Joi.string().required(),
	textarea_id: Joi.string().required(),
	url: Joi.string().required(),
})

const ratingSchema = Joi.object({
	device_id: Joi.string().required(),
	textarea_id: Joi.string().required(),
	rephrasing_score: Joi.number().required(),
	reasoning_score: Joi.number().required(),
	is_suggestion_accepted: Joi.boolean().optional(),
})

module.exports = {
	reviewLogSchema,
	feedbackSchema,
	ratingSchema,
}
