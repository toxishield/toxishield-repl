/**
 * AWS credentials configuration for Bedrock-based classifiers (Claude, Llama).
 *
 * Copy this file to config.local.js and fill in your credentials.
 * config.local.js is gitignored — never commit real credentials.
 *
 * Alternatively, set environment variables:
 *   AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY
 * and remove the explicit credential passing in classify.js.
 */

const config = {
	aws: {
		accessKey: process.env.AWS_ACCESS_KEY_ID || 'YOUR_AWS_ACCESS_KEY_ID',
		secret: process.env.AWS_SECRET_ACCESS_KEY || 'YOUR_AWS_SECRET_ACCESS_KEY',
	},
}

export default config
