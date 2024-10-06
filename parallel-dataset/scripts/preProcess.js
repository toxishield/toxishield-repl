// const AnthropicBedrock = require('@anthropic-ai/bedrock-sdk')
import AnthropicBedrock from '@anthropic-ai/bedrock-sdk'
import config from './config.js'
import csv from 'csv-parser'
import fs from 'fs'
import readline from 'readline'
import { exit } from 'process'

const client = new AnthropicBedrock({
	// Authenticate by either providing the keys below or use the default AWS credential providers, such as
	// using ~/.aws/credentials or the "AWS_SECRET_ACCESS_KEY" and "AWS_ACCESS_KEY_ID" environment variables.
	awsAccessKey: config.aws.accessKey,
	awsSecretKey: config.aws.secret,

	// Temporary credentials can be used with awsSessionToken.
	// Read more at https://docs.aws.amazon.com/IAM/latest/UserGuide/id_credentials_temp.html.
	// awsSessionToken: '<session_token>',

	// awsRegion changes the aws region to which the request is made. By default, we read AWS_REGION,
	// and if that's not present, we default to us-east-1. Note that we do not read ~/.aws/config for the region.
	awsRegion: 'us-east-1',
})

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
	const inputFilePath = './data/new-dataset-toxic.csv'
	const outputFilePath = './data/preprocess.csv'
	const uniqueDelim = '${$=$]$'
	// Write header to output file
	fs.writeFileSync(
		outputFilePath,
		`comment_id${uniqueDelim}toxic${uniqueDelim}has_profanity\n`
	)

	// let count = 0
	const data = []
	// Read csv file and process each row
	fs.createReadStream(inputFilePath)
		.pipe(csv())
		.on('data', row => {
			if (row.HasProfane !== 'Yes') {
				data.push(row)
			}
		})
		.on('end', async () => {
			console.log(
				`CSV file successfully processed and transformed. Starting detoxification for ${data.length} rows...`
			)
			for (let i = 0; i < data.length; i++) {
				const row = data[i]
				try {
					console.log(
						`Row: ${row.CommentID}\nToxic: ${row.Text}\nProfane: ${row.HasProfane}\n----------------------------------------------\n`
					)
					// Write transformed row to output file
					const transformedRow = {
						header1: row.CommentID,
						header2: row.Text,
						// header3: message.output_message,
						// header4: message.toxicity_score,
						// header5: message.rationale,
						// header6: res.id,
						// header7: JSON.stringify(res.usage),
					}
					const csvRow = `${transformedRow.header1}${uniqueDelim}${transformedRow.header2}\n`

					fs.appendFileSync(outputFilePath, csvRow)
				} catch (error) {
					console.log('Error: ', error)
				}
			}
		})

	console.log('Processing complete. Exiting...')
}

main().catch(console.error)
