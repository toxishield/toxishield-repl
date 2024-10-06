import fs from 'fs'
import readline from 'readline'
import { Pinecone } from '@pinecone-database/pinecone'

// Function to read the file and extract numbers
async function extractNumbersFromFile(filePath) {
	const fileStream = fs.createReadStream(filePath)
	const rl = readline.createInterface({
		input: fileStream,
		crlfDelay: Infinity,
	})

	const numbers = []

	for await (const line of rl) {
		// Use regex to extract the number after "Duplicate: "
		const match = line.match(/Duplicate:\s*(\d+)/)
		if (match) {
			// Convert the matched string to a number and push it to the array
			numbers.push(Number(match[1]))
		}
	}

	return numbers
}

// Example usage:
const filePath = './duplicates.txt' // Replace with your file path
extractNumbersFromFile(filePath)
	.then(async numbers => {
		console.log('Extracted Numbers:', numbers)

		// remove from pinecone in chunks of 10
		const chunkSize = 10
		const chunks = []
		for (let i = 0; i < numbers.length; i += chunkSize) {
			chunks.push(numbers.slice(i, i + chunkSize))
		}

		const pc = new Pinecone({ apiKey: 'b01ecc2d-b2f8-4c65-9303-b5269d90c696' })
		const index = pc.index('toxicr-index')

		let count = 0
		for (const chunk of chunks) {
			try {
				count += 1
				await index.deleteMany(chunk.map(id => id.toString()))
				console.log('Deleted chunk:', count)
			} catch (error) {
				console.log(error)
				console.log('failed for chunk:\n-----')
				console.log(chunk, '\n-----')
			}
		}
	})
	.catch(error => {
		console.error('Error reading file:', error)
	})
