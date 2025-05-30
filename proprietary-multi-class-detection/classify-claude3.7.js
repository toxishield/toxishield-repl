// import Anthropic from '@anthropic-ai/sdk'
import AnthropicBedrock from '@anthropic-ai/bedrock-sdk'
import config from '../config.js'

import csv from 'csv-parser'
import fs from 'fs'
import SYSTEM_PROMPT from './iterations/iter-2.prompt.js'

const client = new AnthropicBedrock({
	awsAccessKey: config.aws.accessKey,
	awsSecret: config.aws.secret,
	awsRegion: 'us-east-1',
})

async function classify(toxic_text) {
	try {
		const message = await client.messages.create({
			// model: 'apac.anthropic.claude-3-5-sonnet-20240620-v1:0',
			// model: 'us.anthropic.claude-3-5-sonnet-20241022-v2:0',
			// model: 'apac.anthropic.claude-3-5-sonnet-20241022-v2:0',
			model: 'us.anthropic.claude-3-7-sonnet-20250219-v1:0',
			max_tokens: 3500,
			system: SYSTEM_PROMPT,
			messages: [
				{
					role: 'user',
					content: [
						{
							type: 'text',
							text: toxic_text,
						},
					],
				},
			],
		})
		console.log(' ========= MESSAGE =========')
		console.log(message)
		console.log(' ========= MESSAGE END =========')

		return { out: message.content[0].text, ...message }
	} catch (error) {
		console.log('======= BEDROCK ERROR =======')
		console.log(error)
		return null
	}
}

// Sleep function to delay execution
function sleepAsync(ms) {
	return new Promise(resolve => setTimeout(resolve, ms))
}

function sleepSync(ms) {
	const end = Date.now() + ms
	while (Date.now() < end) {
		// Busy-wait loop
	}
}

async function main() {
	// Read from csv file in data directory
	// Input and output file paths
	const inputFilePath = './600_PR_dataset_labelled.csv'
	const outputFilePath = './iterations/claude3.7sonnet.csv'
	const uniqueDelim = '${$=$]$'
	// Write header to output file
	fs.writeFileSync(
		outputFilePath,
		`row${uniqueDelim}id${uniqueDelim}Text${uniqueDelim}Label_Original${uniqueDelim}is_toxic${uniqueDelim}classification${uniqueDelim}classification_full${uniqueDelim}msg_id${uniqueDelim}usage${uniqueDelim}response_full\n`
	)

	// let count = 0
	const data = []
	let missing = []
	// Read csv file and process each row

	fs.createReadStream(inputFilePath)
		.pipe(csv())
		.on('data', row => data.push(row))
		.on('end', async () => {
			console.log(
				`CSV file successfully processed and transformed. Starting detoxification for ${data.length} rows...`
			)

			for (let i = 0; i < data.length; i++) {
				const row = data[i]
				console.log(i, row)

				sleepSync(2000)
				// if row less than 1998, skip
				// if (i < 6000) {
				// 	continue
				// }
				// if (i > 2) {
				// 	break
				// }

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
					const match = message.match(/<categories>(.*?)<\/categories>/s)
					const classifications = match ? match[1].trim() : ''
					console.log('Verdict: ' + classifications)

					const cleanMessage = message
						.replace(/[\n\r\t;'"]/g, ' ')
						.replace(/\s+/g, ' ')
						.trim()
					// Write transformed row to output file
					const transformedRow = {
						header0: i + 1,
						header1: row.id,
						header2: row.text
							.replace(/[\n\r\t;'"]/g, ' ')
							.replace(/\s+/g, ' ')
							.trim(),
						header3: row.final_label,
						header4: row.final_binary_label,
						header5: classifications,
						header6: cleanMessage,
						header7: res.id,
						header8: JSON.stringify(res.usage),
						header9: JSON.stringify(res),
					}
					const csvRow = `${transformedRow.header0}${uniqueDelim}${transformedRow.header1}${uniqueDelim}${transformedRow.header2}${uniqueDelim}${transformedRow.header3}${uniqueDelim}${transformedRow.header4}${uniqueDelim}${transformedRow.header5}${uniqueDelim}${transformedRow.header6}${uniqueDelim}${transformedRow.header7}${uniqueDelim}${transformedRow.header8}${uniqueDelim}${transformedRow.header9}\n`
					// Append row to output file

					fs.appendFileSync(outputFilePath, csvRow)
				} catch (error) {
					console.log('======= ERROR ======')
					console.log(error)
				}
			}
		})

	console.log('Processing complete. Exiting...')
}

main().catch(console.error)
