const dotenv = require('dotenv')

dotenv.config()

module.exports = {
	PORT: process.env.PORT || 3000,
	env: process.env.NODE_ENV || 'dev',
	postgres: {
		host: process.env.PGHOST,
		database: process.env.PGDATABASE,
		user: process.env.PGUSER,
		password: process.env.PGPASSWORD,
		endpointId: process.env.ENDPOINT_ID,
	},
	openai: {
		baseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com',
		apiKey: process.env.OPENAI_API_KEY,
		model: process.env.OPENAI_MODEL || 'gpt-4o-mini-2024-07-18',
	},
	openrouter: {
		baseUrl: 'https://openrouter.ai/api/v1',
		apiKey: process.env.OPENROUTER_API_KEY,
	},
	aws: {
		region: process.env.AWS_REGION,
		accessKeyId: process.env.AWS_ACCESS_KEY_ID,
		secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
	},
}
