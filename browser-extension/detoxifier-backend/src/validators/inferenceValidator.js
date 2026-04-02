const Joi = require('joi')

const openAICompleteSchema = Joi.object({
	text: Joi.string().required(),
	device_id: Joi.string().allow(null),
	textarea_id: Joi.string().allow(null),
	model: Joi.string().allow(null),
	toxicity_score: Joi.array()
		.items(
			Joi.array().ordered(
				Joi.string().required(),
				Joi.number().min(0).max(100).required()
			)
		)
		.allow(null),
})

module.exports = {
	openAICompleteSchema,
}
