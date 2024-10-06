import { Pinecone } from '@pinecone-database/pinecone'
import axios from 'axios'
// import config from './config'
import csv from 'csv-parser'
import fs from 'fs'

async function getVectorIndex(index_name) {
	const pc = new Pinecone({
		apiKey: 'b01ecc2d-b2f8-4c65-9303-b5269d90c696',
	})

	const index = pc.index(index_name)

	return index
}

// params: {
//     vectors: number[][]
//     ids: string[]
//     metadata: T
//     // namespace: string
//   }

async function upsertRecords(index_name, params) {
	const { vectors, ids } = params

	const index = await getVectorIndex(index_name)

	if (!index) {
		throw new Error(`Index '${index_name}' does not exist`)
	}

	const records = vectors.map((vector, i) => ({
		values: vector, // Add the 'values' property
		id: ids[i],
		metadata: params.metadata,
	}))

	await index.upsert(records)
	// await index.upsert([{
	// 	id: '1',
	// 	values: [1, 2, 3],
	// 	metadata: {
	// 		name: 'test',
	// 	},
	// }])
	return
}

const baseUrl = 'https://api.openai.com'
const openaiApiKey =
	'sk-svcacct-XI4ld8maip4DgY6hwAlF2kF8EQWBifSpSdviCPnrarmU8-5g4LtYnT3BlbkFJoPDqoqbeCRKZ68Y7UAzat2-3uT5UoVj7dKHPEXzQCWggA6yFD4CAA'
const getOpenaiEmbeddings = async text => {
	try {
		const res = await axios.post(
			`${baseUrl}/v1/embeddings`,
			{
				input: text,
				model: 'text-embedding-3-small',
			},
			{
				headers: {
					'Content-Type': 'application/json',
					Authorization: `Bearer ${openaiApiKey}`,
				},
			}
		)
		return res.data
	} catch (error) {
		console.log(error)
		return null
	}
}

function sleepSync(ms) {
	const end = Date.now() + ms
	while (Date.now() < end) {
		// Busy-wait loop
	}
}

async function vectorize(message, row) {
	const index_name = 'toxicr-index'

	const embeddingRes = await getOpenaiEmbeddings(message)

	if (!embeddingRes) {
		return null
	}

	if (!embeddingRes['data'] || embeddingRes['data'].length === 0) {
		return null
	}
	const embedding = embeddingRes['data'][0]['embedding']

	try {
		await upsertRecords(index_name, {
			vectors: [embedding],
			ids: [row?.id.toString()],
			//all values of the metadata must be in string format
			metadata: {
				id: row.id.toString(),
				idx: row.idx.toString(),
				detoxified_message: row.detoxified_message.toString(),
				rationale: row.rationale.toString(),
				toxicity_score: row.toxicity_score.toString(),
				row: JSON.stringify(row),
			},
		})
	} catch (error) {
		console.log(error)
		return null
	}
	return { success: true, id: row.id }
}

// Function to write an array of objects to a JSONL file
function writeJsonlFile(filePath, jsonArray) {
	const fileStream = fs.createWriteStream(filePath, { flags: 'a' })

	jsonArray.forEach(jsonObject => {
		const jsonString = JSON.stringify(jsonObject)
		fileStream.write(jsonString + '\n')
	})

	fileStream.end()
	console.log(`JSONL file '${filePath}' created/updated successfully.`)
}

async function main() {
	// Read from csv file in data directory
	// Input and output file paths
	const inputFilePath = './data/ToxiCR-detoxified-dataset-full.csv'
	// const outputFilePath = './data/out_6000_end.csv'
	// const uniqueDelim = '${$=$]$'
	// // Write header to output file
	// fs.writeFileSync(
	// 	outputFilePath,
	// 	`row${uniqueDelim}comment_id${uniqueDelim}toxic${uniqueDelim}non_toxic${uniqueDelim}toxicity_score${uniqueDelim}rationale${uniqueDelim}claude_msg_id${uniqueDelim}usage\n`
	// )

	const data = []
	// Read csv file and process each row
	fs.createReadStream(inputFilePath)
		.pipe(csv())
		.on('data', row => data.push(row))
		.on('end', async () => {
			console.log(
				`CSV file successfully processed and transformed. Starting vectorization for ${data.length} rows...`
			)
			const batch = []
			for (let i = 0; i < data.length; i++) {
				const row = data[i]
				// if row less than 1998, skip
				// if (i < 3706) {
				// 	continue
				// }
				console.log(
					`Processing row [${row.idx}-${i + 1}]: ${row.toxic_messages}`
				)

				try {
					const batchEmbedding = {
						custom_id: row.id,
						method: 'POST',
						url: '/v1/embeddings',
						body: {
							model: 'text-embedding-3-small',
							input: row.toxic_messages,
						},
					}
					batch.push(batchEmbedding)

					console.log(`Processing row [${row.idx}-${i + 1}] Successful`)
				} catch (error) {
					console.log('======= ERROR ======')
					console.log(error)
				}

				writeJsonlFile('./data/batch-embeddings.jsonl', batch)
			}
		})

	console.log('Processing complete. Exiting...')
}

main().catch(console.error)
