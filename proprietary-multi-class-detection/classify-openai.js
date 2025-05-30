import axios from 'axios'
import config from '../config.js'
import csv from 'csv-parser'
import fs from 'fs'
import SYSTEM_PROMPT from './iterations/iter-2.prompt.js'

async function chatCompletion(prompt) {
	const OPENAI_API_KEY =
		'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'
	const res = await axios.post(
		'https://api.openai.com/v1/chat/completions',
		{
			model: 'gpt-4o-mini',
			// model: 'o3-mini',
			// response_format: { type: 'json_object' },
			messages: prompt,
			// temperature: 0,
			// top_p: 1,
			// frequency_penalty: 0,
			// presence_penalty: 0,
			// max_tokens: 100,
			// stop: ['You:'],
		},
		{
			headers: {
				'Content-Type': 'application/json',
				// Authorization: `Bearer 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`,
				Authorization: `Bearer ${OPENAI_API_KEY}`,
			},
		}
	)
	return res.data
}

async function classify(toxic_text) {
	try {
		const prompt = [
			{
				role: 'system',
				content: SYSTEM_PROMPT,
			},
		]

		prompt.push({
			role: 'user',
			content: toxic_text,
		})

		const completion = await chatCompletion(prompt)
		// console.log(completion)
		const detox_out = completion.choices[0]['message']['content']
		// const detox_out = JSON.parse(completion.choices[0]['message']['content'])

		console.log(detox_out)
		return { out: detox_out, ...completion }
	} catch (error) {
		console.log('======= OPENAI ERROR =======')
		console.log(JSON.stringify(error))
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
	// const inputFilePath = './data/new-dataset-toxic.csv'
	// const inputFilePath = '../data/38k-detection-dataset-full.csv'
	const inputFilePath = './600_PR_dataset_labelled.csv'
	const outputFilePath = './iterations/multiclass-gpt4o-mini-reasoning.csv'
	const uniqueDelim = '${$=$]$'
	// Write header to output file
	fs.writeFileSync(
		outputFilePath,
		`row${uniqueDelim}id${uniqueDelim}Text${uniqueDelim}Label_Original${uniqueDelim}is_toxic${uniqueDelim}classification${uniqueDelim}rationale${uniqueDelim}output_full${uniqueDelim}msg_id${uniqueDelim}usage${uniqueDelim}response_full\n`
	)

	// let count = 0
	const data = []
	// Read csv file and process each row
	fs.createReadStream(inputFilePath)
		// .pipe(csv({ separator: '${$=$]$' }))
		.pipe(csv())
		.on('data', row => data.push(row))
		.on('end', async () => {
			console.log(
				`CSV file successfully processed and transformed. Starting classification for ${data.length} rows...`
			)

			// const RANDOM_LEN = 10
			// const randomIndices = Array.from({ length: data.length }, (_, i) => i)
			// 	.sort(() => Math.random() - 0.5)
			// 	.slice(0, RANDOM_LEN)

			for (let i = 0; i < data.length; i++) {
				// for (let i = 0; i < randomIndices.length; i++) {
				// const randomIndex = randomIndices[i]
				// const row = data[randomIndex]
				const row = data[i]
				console.log(i + 1, row)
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
					// console.log(res)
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

					// Write transformed row to output file
					// // `row${uniqueDelim}Text${uniqueDelim}is_toxic${uniqueDelim}classification${uniqueDelim}rationale${uniqueDelim}msg_id${uniqueDelim}response_full\n`

					const match = message.match(/<categories>(.*?)<\/categories>/s)
					const rationaleMatch = message.match(/<rationale>(.*?)<\/rationale>/s)

					const classifications = match ? match[1].trim() : ''
					const rationale = rationaleMatch
						? rationaleMatch[1].trim()
						: 'No rationale provided'
					console.log('Verdict: ' + classifications, rationale)

					const cleanMessage = message
						.replace(/[\n\r\t;'"]/g, ' ')
						.replace(/\s+/g, ' ')
						.trim()

					const transformedRow = {
						header0: i + 601,
						header1: row.id,
						header2: row.text
							.replace(/[\n\r\t;'"]/g, ' ')
							.replace(/\s+/g, ' ')
							.trim(),
						header3: row.final_label,
						header4: row.final_binary_label,
						// header3: 'None: Is not toxic',
						// header4: 0,
						header5: classifications,
						header6: rationale,
						header7: cleanMessage,
						header8: res.id,
						header9: JSON.stringify(res.usage),
						header10: JSON.stringify(res),
					}
					const csvRow = `${transformedRow.header0}${uniqueDelim}${transformedRow.header1}${uniqueDelim}${transformedRow.header2}${uniqueDelim}${transformedRow.header3}${uniqueDelim}${transformedRow.header4}${uniqueDelim}${transformedRow.header5}${uniqueDelim}${transformedRow.header6}${uniqueDelim}${transformedRow.header7}${uniqueDelim}${transformedRow.header8}${uniqueDelim}${transformedRow.header9}${uniqueDelim}${transformedRow.header10}\n`
					// console.log(csvRow)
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
