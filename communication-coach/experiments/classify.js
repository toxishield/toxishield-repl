/**
 * Consolidated multiclass toxicity classification runner.
 *
 * Replaces the per-model classify-*.js scripts with a single parameterised
 * entry point. All original CSV output formats, delimiters, retry logic, and
 * sleep behaviour are preserved so that existing iteration CSV files can be
 * reproduced.
 *
 * Usage:
 *   node classify.js --provider claude   --model claude-3-5-haiku     [--input ...] [--output ...] [--row-offset 1] [--sleep 0]
 *   node classify.js --provider claude   --model claude-3-7-sonnet    [--sleep 2000]
 *   node classify.js --provider claude   --model claude-3-opus
 *   node classify.js --provider openai   --model gpt-4o-mini          [--row-offset 601]
 *   node classify.js --provider llama    --model llama3-3-70b
 *   node classify.js --provider llama    --model llama3-2-3b
 *   ... etc.
 *
 * Run  node classify.js --list  to see all pre-configured model presets.
 * Run  node classify.js --help  for full usage information.
 */

import csv from 'csv-parser'
import fs from 'fs'
import SYSTEM_PROMPT from './prompts/iter-14.prompt.js'

// ---------------------------------------------------------------------------
// Model presets -- each entry captures the settings that formerly lived in a
// dedicated file.  "provider" selects the classify function; everything else
// feeds into the main() loop.
// ---------------------------------------------------------------------------

const MODEL_PRESETS = {
	// Claude family (Anthropic Bedrock SDK)
	'claude-3-5-haiku': {
		provider: 'claude',
		modelId: 'us.anthropic.claude-3-5-haiku-20241022-v1:0',
		output: './model-comparison-results/claude3_5haiku.csv',
		sleepPerRow: 0,
	},
	'claude-3-7-sonnet': {
		provider: 'claude',
		modelId: 'us.anthropic.claude-3-7-sonnet-20250219-v1:0',
		output: './model-comparison-results/claude3.7sonnet.csv',
		sleepPerRow: 2000,
	},
	'claude-3-opus': {
		provider: 'claude',
		modelId: 'us.anthropic.claude-3-opus-20240229-v1:0',
		output: './model-comparison-results/claude3opus.csv',
		sleepPerRow: 2000,
	},

	// OpenAI family (REST via axios)
	'gpt-4o-mini': {
		provider: 'openai',
		modelId: 'gpt-4o-mini',
		output: './model-comparison-results/multiclass-gpt4o-mini-reasoning.csv',
		rowOffset: 601,
	},

	// Llama family (AWS Bedrock InvokeModelCommand)
	'llama3-3-70b': {
		provider: 'llama',
		modelId: 'us.meta.llama3-3-70b-instruct-v1:0',
		output: './model-comparison-results/llama3_3_70B.csv',
	},
	'llama3-1-70b': {
		provider: 'llama',
		modelId: 'us.meta.llama3-1-70b-instruct-v1:0',
		output: './model-comparison-results/llama3_1_70B.csv',
	},
	'llama3-1-8b': {
		provider: 'llama',
		modelId: 'us.meta.llama3-1-8b-instruct-v1:0',
		output: './model-comparison-results/llama3_1_8B.csv',
	},
	'llama3-2-1b': {
		provider: 'llama',
		modelId: 'us.meta.llama3-2-1b-instruct-v1:0',
		output: './model-comparison-results/llama3_2_1B.csv',
	},
	'llama3-2-3b': {
		provider: 'llama',
		modelId: 'us.meta.llama3-2-3b-instruct-v1:0',
		output: './model-comparison-results/llama3_2_3B.csv',
	},
	'llama3-2-90b': {
		provider: 'llama',
		modelId: 'us.meta.llama3-2-90b-instruct-v1:0',
		output: './model-comparison-results/llama3_2_90B.csv',
	},
}

// ---------------------------------------------------------------------------
// CLI argument parsing (intentionally dependency-free)
// ---------------------------------------------------------------------------

function parseArgs(argv) {
	const args = {}
	for (let i = 2; i < argv.length; i++) {
		const arg = argv[i]
		if (arg === '--help' || arg === '-h') {
			args.help = true
		} else if (arg === '--list') {
			args.list = true
		} else if (arg.startsWith('--')) {
			const key = arg.replace(/^--/, '')
			const next = argv[i + 1]
			if (next && !next.startsWith('--')) {
				args[key] = next
				i++
			} else {
				args[key] = true
			}
		}
	}
	return args
}

function printHelp() {
	console.log(`
Usage: node classify.js --provider <provider> --model <model-key-or-id> [options]

Options:
  --provider <claude|openai|llama>  API provider (required unless using a preset)
  --model <key>                     Preset key (e.g. "claude-3-5-haiku") or raw model ID
  --input <path>                    Input CSV  (default: ./data/600_PR_dataset_labelled.csv)
  --output <path>                   Output CSV (default: from preset or stdout name)
  --row-offset <n>                  Starting row number offset (default: 1)
  --sleep <ms>                      Sleep between rows in ms   (default: 0)
  --list                            List all model presets
  --help                            Show this help message
`)
}

function printPresets() {
	console.log('\nAvailable model presets:\n')
	console.log('  Key                  Provider   Model ID')
	console.log('  ---                  --------   --------')
	for (const [key, preset] of Object.entries(MODEL_PRESETS)) {
		console.log(
			`  ${key.padEnd(22)} ${preset.provider.padEnd(10)} ${preset.modelId}`
		)
	}
	console.log()
}

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

const DELIM = '${$=$]$'

function sleepSync(ms) {
	const end = Date.now() + ms
	while (Date.now() < end) {
		// Busy-wait (preserved from originals for rate-limit compliance)
	}
}

function sanitize(text) {
	return text.replace(/[\n\r\t;'"]/g, ' ').replace(/\s+/g, ' ').trim()
}

function readCsvAsync(filePath) {
	return new Promise((resolve, reject) => {
		const rows = []
		fs.createReadStream(filePath)
			.pipe(csv())
			.on('data', row => rows.push(row))
			.on('end', () => resolve(rows))
			.on('error', reject)
	})
}

// ---------------------------------------------------------------------------
// Provider: Claude  (Anthropic Bedrock SDK)
// ---------------------------------------------------------------------------

async function createClaudeClassifier(modelId) {
	const { default: AnthropicBedrock } = await import(
		'@anthropic-ai/bedrock-sdk'
	)
	const { default: config } = await import('./config.js')

	const client = new AnthropicBedrock({
		awsAccessKey: config.aws.accessKey,
		awsSecret: config.aws.secret,
		awsRegion: 'us-east-1',
	})

	return async function classifyClaude(text) {
		try {
			const message = await client.messages.create({
				model: modelId,
				max_tokens: 3500,
				system: SYSTEM_PROMPT,
				messages: [
					{
						role: 'user',
						content: [{ type: 'text', text }],
					},
				],
			})
			return { out: message.content[0].text, ...message }
		} catch (error) {
			console.log('======= BEDROCK ERROR =======')
			console.log(error)
			return null
		}
	}
}

function formatClaudeUsage(res) {
	return JSON.stringify(res.usage)
}

// ---------------------------------------------------------------------------
// Provider: OpenAI  (axios REST)
// ---------------------------------------------------------------------------

async function createOpenaiClassifier(modelId) {
	const { default: axios } = await import('axios')
	const OPENAI_API_KEY = process.env.OPENAI_API_KEY || 'YOUR_OPENAI_API_KEY'

	return async function classifyOpenai(text) {
		try {
			const prompt = [
				{ role: 'system', content: SYSTEM_PROMPT },
				{ role: 'user', content: text },
			]
			const completion = await axios.post(
				'https://api.openai.com/v1/chat/completions',
				{ model: modelId, messages: prompt },
				{
					headers: {
						'Content-Type': 'application/json',
						Authorization: `Bearer ${OPENAI_API_KEY}`,
					},
				}
			)
			const out = completion.data.choices[0].message.content
			return { out, ...completion.data }
		} catch (error) {
			console.log('======= OPENAI ERROR =======')
			console.log(JSON.stringify(error))
			return null
		}
	}
}

function formatOpenaiUsage(res) {
	return JSON.stringify(res.usage)
}

// ---------------------------------------------------------------------------
// Provider: Llama  (AWS Bedrock InvokeModelCommand)
// ---------------------------------------------------------------------------

async function createLlamaClassifier(modelId) {
	const { BedrockRuntimeClient, InvokeModelCommand } = await import(
		'@aws-sdk/client-bedrock-runtime'
	)

	const client = new BedrockRuntimeClient({ region: 'us-east-1' })

	return async function classifyLlama(text) {
		try {
			const prompt = `
		<|begin_of_text|>
		<|start_header_id|>system<|end_header_id|>
		${SYSTEM_PROMPT}
		<|start_header_id|>user<|end_header_id|>
		${text}
		<|eot_id|>
		<|start_header_id|>assistant<|end_header_id|>
		`
			const command = new InvokeModelCommand({
				body: JSON.stringify({ prompt, max_gen_len: 3500 }),
				accept: 'application/json',
				modelId,
			})
			const response = await client.send(command)
			const json = JSON.parse(new TextDecoder('utf-8').decode(response.body))
			return { out: json.generation, ...json }
		} catch (error) {
			console.log('======= BEDROCK ERROR =======')
			console.log(error)
			return null
		}
	}
}

function formatLlamaUsage(res) {
	return res.prompt_token_count + res.generation_token_count
}

// ---------------------------------------------------------------------------
// Provider registry
// ---------------------------------------------------------------------------

const PROVIDERS = {
	claude: {
		createClassifier: createClaudeClassifier,
		formatUsage: formatClaudeUsage,
		hasRationale: false,
	},
	openai: {
		createClassifier: createOpenaiClassifier,
		formatUsage: formatOpenaiUsage,
		hasRationale: true,
	},
	llama: {
		createClassifier: createLlamaClassifier,
		formatUsage: formatLlamaUsage,
		hasRationale: false,
	},
}

// ---------------------------------------------------------------------------
// CSV output helpers
//
// Two header shapes exist across the original scripts:
//   Standard (claude, llama): row | id | Text | Label_Original | is_toxic | classification | classification_full | msg_id | usage | response_full
//   OpenAI:                   row | id | Text | Label_Original | is_toxic | classification | rationale | output_full | msg_id | usage | response_full
// ---------------------------------------------------------------------------

function writeHeader(outputPath, hasRationale) {
	if (hasRationale) {
		fs.writeFileSync(
			outputPath,
			`row${DELIM}id${DELIM}Text${DELIM}Label_Original${DELIM}is_toxic${DELIM}classification${DELIM}rationale${DELIM}output_full${DELIM}msg_id${DELIM}usage${DELIM}response_full\n`
		)
	} else {
		fs.writeFileSync(
			outputPath,
			`row${DELIM}id${DELIM}Text${DELIM}Label_Original${DELIM}is_toxic${DELIM}classification${DELIM}classification_full${DELIM}msg_id${DELIM}usage${DELIM}response_full\n`
		)
	}
}

function appendRow(
	outputPath,
	{ index, row, classifications, rationale, cleanMessage, res, formatUsage, hasRationale, rowOffset }
) {
	const rowNum = index + rowOffset
	const cleanText = sanitize(row.text)
	const usage = formatUsage(res)

	if (hasRationale) {
		const csvRow = [
			rowNum,
			row.id,
			cleanText,
			row.final_label,
			row.final_binary_label,
			classifications,
			rationale,
			cleanMessage,
			res.id,
			usage,
			JSON.stringify(res),
		].join(DELIM)
		fs.appendFileSync(outputPath, csvRow + '\n')
	} else {
		const csvRow = [
			rowNum,
			row.id,
			cleanText,
			row.final_label,
			row.final_binary_label,
			classifications,
			cleanMessage,
			res.id,
			usage,
			JSON.stringify(res),
		].join(DELIM)
		fs.appendFileSync(outputPath, csvRow + '\n')
	}
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
	const args = parseArgs(process.argv)

	if (args.help) {
		printHelp()
		return
	}
	if (args.list) {
		printPresets()
		return
	}

	// Resolve preset or manual configuration
	const modelKey = args.model
	if (!modelKey) {
		console.error('Error: --model is required. Run with --list to see presets.')
		process.exit(1)
	}

	const preset = MODEL_PRESETS[modelKey]
	const providerName = args.provider || (preset && preset.provider)
	if (!providerName || !PROVIDERS[providerName]) {
		console.error(
			`Error: --provider must be one of: ${Object.keys(PROVIDERS).join(', ')}`
		)
		process.exit(1)
	}

	const modelId = preset ? preset.modelId : modelKey
	const inputPath = args.input || './data/600_PR_dataset_labelled.csv'
	const outputPath = args.output || (preset && preset.output) || `./model-comparison-results/${modelKey}.csv`
	const rowOffset = Number(args['row-offset']) || (preset && preset.rowOffset) || 1
	const sleepPerRow = Number(args.sleep) || (preset && preset.sleepPerRow) || 0

	const provider = PROVIDERS[providerName]
	const classify = await provider.createClassifier(modelId)

	console.log(`Provider:   ${providerName}`)
	console.log(`Model:      ${modelId}`)
	console.log(`Input:      ${inputPath}`)
	console.log(`Output:     ${outputPath}`)
	console.log(`Row offset: ${rowOffset}`)
	console.log(`Sleep/row:  ${sleepPerRow}ms`)
	console.log()

	writeHeader(outputPath, provider.hasRationale)

	const data = await readCsvAsync(inputPath)
	console.log(
		`CSV file successfully processed. Starting classification for ${data.length} rows...`
	)

	for (let i = 0; i < data.length; i++) {
		const row = data[i]
		console.log(i, row)

		if (sleepPerRow > 0) {
			sleepSync(sleepPerRow)
		}

		try {
			let res = await classify(row.text)

			if (!res) {
				console.log(
					`Error processing row ${i + 1}, will sleep and retry...`
				)
				sleepSync(90000)
				res = await classify(row.text)
				if (!res) {
					console.log('Error processing row:', i)
					continue
				}
			}

			const message = res.out
			const categoriesMatch = message.match(
				/<categories>(.*?)<\/categories>/s
			)
			const rationaleMatch = message.match(
				/<rationale>(.*?)<\/rationale>/s
			)
			const classifications = categoriesMatch
				? categoriesMatch[1].trim()
				: ''
			const rationale = rationaleMatch
				? rationaleMatch[1].trim()
				: 'No rationale provided'

			console.log('Verdict: ' + classifications)

			const cleanMessage = sanitize(message)

			appendRow(outputPath, {
				index: i,
				row,
				classifications,
				rationale,
				cleanMessage,
				res,
				formatUsage: provider.formatUsage,
				hasRationale: provider.hasRationale,
				rowOffset,
			})
		} catch (error) {
			console.log('======= ERROR ======')
			console.log(error)
		}
	}

	console.log('Processing complete. Exiting...')
}

main().catch(console.error)
