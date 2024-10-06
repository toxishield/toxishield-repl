import dotenv from 'dotenv'

dotenv.config()

const startTime = new Date().getTime().toString()

export default {
	port: process.env.APPID || 4000,
	env: process.env.NODE_ENV || 'dev',
	deployed: process.env.DEPLOYED === 'true',
	aws: {
		bucketName: process.env.BUCKET_NAME,
		accessKey: process.env.S3_ACCESS_KEY,
		secret: process.env.S3_SECRET,
	},
	openai: {
		chatModel:
			process.env.NODE_ENV === 'dev'
				? 'gpt-3.5-turbo-1106'
				: 'gpt-3.5-turbo-1106',
		apiKey: process.env.OPENAI_API_KEY || '',
		baseUrl: process.env.OPENAI_BASE_URL || '',
	},
	langsmith: {
		apiKey: process.env.LANGSMITH_API_KEY || '',
		apiUrl: process.env.LANGSMITH_API_URL || '',
	},
	postgres: {
		database: process.env.DB_NAME || 'toxic-app-dev',
		username: process.env.DB_USER || 'root',
		password: process.env.DB_PASS || '',
		schema: process.env.DB_SCHEMA || 'public',
	},
	token: {
		ignoreExpiration: process.env.TOKEN_IGNORE_EXPIRATION === 'true',
		access: {
			secret: (process.env.ACCESS_TOKEN_SECRET || 'secret') + startTime,
			expiresIn: process.env.ACCESS_TOKEN_LIFE || '15 minutes',
		},
		refresh: {
			secret: process.env.REFRESH_TOKEN_SECRET || 'secret',
			expiresIn: process.env.REFRESH_TOKEN_LIFE || '1 days',
		},
		service: {
			secret: process.env.SERVICE_JWT_SECRET || 'secret',
		},
	},
	google: {
		clientId: process.env.GOOGLE_OAUTH_CLIENT_ID || '',
		clientSecret: process.env.GOOGLE_OAUTH_CLIENT_SECRET || '',
		redirectUri: process.env.GOOGLE_OAUTH_REDIRECT_URI || '',
	},
	frontend: {
		url:
			process.env.NODE_ENV === 'dev'
				? 'http://localhost:1111'
				: process.env.FRONTEND_URL || '',
	},
	backend: {
		domain: process.env.BACKEND_DOMAIN || 'localhost',
		secure: process.env.BACKEND_SECURE === 'true',
	},
	logtail: {
		apiKey: process.env.LOGTAIL_API_KEY || '',
	},
}
