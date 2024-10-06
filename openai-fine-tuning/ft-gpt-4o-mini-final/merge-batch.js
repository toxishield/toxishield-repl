import fs from 'fs'
import readline from 'readline'

// Function to combine multiple JSONL files into one
async function combineJsonlFiles(inputFilePaths, outputFilePath) {
	const outputStream = fs.createWriteStream(outputFilePath)

	for (const inputFilePath of inputFilePaths) {
		const inputStream = fs.createReadStream(inputFilePath)
		const rl = readline.createInterface({
			input: inputStream,
			crlfDelay: Infinity,
		})

		for await (const line of rl) {
			outputStream.write(line + '\n')
		}

		inputStream.close()
	}

	outputStream.end()
	console.log(`Files combined into '${outputFilePath}'.`)
}

// Example usage:
const inputFilePaths = [
	'batch_mTP2wo4Wwh3TyOYjpGYqu9Tl_1_output.jsonl',
	'batch_G4F64kiZqC3d75OpWoIlhtCo_2_output.jsonl',
	'batch_deCimNqACt5WGenlaveu7GTV_3_output.jsonl',
	'batch_AaZSQK8ew4EmYnkWPXrdvHE2_4_output.jsonl',
]

const outputFilePath = 'ft-gpt-4o-mini-toxishield-test-inference-10k.jsonl' // Specify the output file path
combineJsonlFiles(inputFilePaths, outputFilePath)
