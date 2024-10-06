import fs from 'fs'
import readline from 'readline'
import path from 'path'

// Function to split a large JSONL file into smaller files
async function splitJsonlFile(inputFilePath, linesPerFile = 500) {
	const inputStream = fs.createReadStream(inputFilePath)
	const rl = readline.createInterface({
		input: inputStream,
		crlfDelay: Infinity,
	})

	let fileCount = 0
	let lineCount = 0
	let currentOutputStream = null

	for await (const line of rl) {
		if (lineCount % linesPerFile === 0) {
			if (currentOutputStream) {
				currentOutputStream.end()
			}
			const outputFilePath = path.join(
				path.dirname(inputFilePath),
				`embedding_part_${++fileCount}.jsonl`
			)
			currentOutputStream = fs.createWriteStream(outputFilePath)
			console.log(`Writing to file: ${outputFilePath}`)
		}

		currentOutputStream.write(line + '\n')
		lineCount++
	}

	if (currentOutputStream) {
		currentOutputStream.end()
	}

	console.log(`Splitting completed. Created ${fileCount} files.`)
}

// Example usage:
const inputFilePath = './data/batch-embeddings-full.jsonl' // Replace with your file path
splitJsonlFile(inputFilePath)
