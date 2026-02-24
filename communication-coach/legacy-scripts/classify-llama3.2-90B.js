import {
	BedrockRuntimeClient,
	InvokeModelCommand,
} from '@aws-sdk/client-bedrock-runtime'

import csv from 'csv-parser'
import fs from 'fs'
import SYSTEM_PROMPT from './iterations/iter-2.prompt.js'

const client = new BedrockRuntimeClient({
	region: 'us-east-1',
})

async function classify(toxic_text) {
	try {
		// Embed the message in Llama 3's prompt format.
		const prompt = `
		<|begin_of_text|>
		<|start_header_id|>system<|end_header_id|>
		${SYSTEM_PROMPT}
		<|start_header_id|>user<|end_header_id|>
		${toxic_text}
		<|eot_id|>
		<|start_header_id|>assistant<|end_header_id|>
		`

		const payload = {
			prompt: prompt,
			max_gen_len: 3500,
			// temperature: 0.5,
		}
		const command = new InvokeModelCommand({
			body: JSON.stringify(payload),
			accept: 'application/json',
			modelId: 'us.meta.llama3-2-90b-instruct-v1:0',
			// modelId: 'meta.llama3-70b-instruct-v1:0',
		})

		// Decode the native response body.
		/** @type {{ generation: string }} */
		// const nativeResponse = JSON.parse(new TextDecoder().decode(response.body))

		const response = await client.send(command)

		// Assuming `response` is the Uint8ArrayBlobAdapter(250) [Uint8Array] shown above

		// Step 1: Convert Uint8Array to String
		const decoder = new TextDecoder('utf-8')
		const responseString = decoder.decode(response.body)
		console.log(' ========= MESSAGE =========')
		console.log(responseString)
		console.log(' ========= MESSAGE END =========')

		// Step 2: Parse the responseString to extract the categories
		const json = JSON.parse(responseString)

		return { out: json.generation, ...json }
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
	const outputFilePath = './iterations/llama3_2_90B.csv'
	const uniqueDelim = '${$=$]$'
	// Write header to output file
	fs.writeFileSync(
		outputFilePath,
		`row${uniqueDelim}id${uniqueDelim}Text${uniqueDelim}Label_Original${uniqueDelim}is_toxic${uniqueDelim}classification${uniqueDelim}classification_full${uniqueDelim}msg_id${uniqueDelim}usage${uniqueDelim}response_full\n`
	)

	// let count = 0
	const data = []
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

				// if row less than 1998, skip
				// if (i < 6000) {
				// 	continue
				// }
				// if (i > 2) {
				// 	break
				// }
				// if (i > 49 && i % 3000 === 0) {
				// 	console.log('Sleeping for 90 seconds...')
				// 	sleepSync(30000 + (i / 1000) * 1000)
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
						header8: res.prompt_token_count + res.generation_token_count,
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
