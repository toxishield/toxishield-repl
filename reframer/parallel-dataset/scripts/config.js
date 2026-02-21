import dotenv from 'dotenv'
dotenv.config()

export default {
	port: process.env.APPID || 4000,
	env: process.env.NODE_ENV || 'dev',
	deployed: process.env.DEPLOYED === 'true',
	development: {
		// url: process.env.DATABASE_URL,
		host: process.env.DB_HOST,
		username: process.env.DB_USER,
		password: process.env.DB_PASS,
		database: process.env.DB_NAME,
		dialect: 'postgres',
		dialectOptions: {
			ssl: {
				require: true,
				rejectUnauthorized: false,
			},
		},
	},
	test: {
		url: process.env.DATABASE_URL,
		dialect: 'postgres',
		dialectOptions: { ssl: { require: true } },
	},
	production: {
		// url: process.env.DATABASE_URL,
		host: process.env.DB_HOST,
		username: process.env.DB_USER,
		password: process.env.DB_PASS,
		database: process.env.DB_NAME,
		dialect: 'postgres',
		dialectOptions: {
			ssl: {
				require: true,
				rejectUnauthorized: false,
			},
		},
	},
	aws: {
		bucketName: process.env.S3_BUCKET_NAME,
		accessKey: process.env.AWS_ACCESS_KEY,
		secret: process.env.AWS_SECRET,
	},
	anthropic: {
		model: process.env.ANTHROPIC_MODEL || '',
		apiKey: process.env.ANTHROPIC_API_KEY || '',
		baseUrl: process.env.ANTHROPIC_BASE_URL || '',
	},
	pinecone: {
		apiKey: process.env.PINECONE_API_KEY || '',
		indexName: process.env.PINECONE_INDEX_NAME || '',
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
}
