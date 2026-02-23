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
	'batch_pbdxFNZPKG2Vd54d72S6KOJ2_1_output.jsonl',
	'batch_LkuucrbDLpIerGNezapPwJjv_2_output.jsonl',
	'batch_iYTAGDRx4IgkMEDtLndxGLNg_3_output.jsonl',
	'batch_UVnzYGz59Xj6PdFtOfHbqjdS_4_output.jsonl',
]

const outputFilePath = 'ft-gpt-35-baseline-test-inference-10k.jsonl' // Specify the output file path
combineJsonlFiles(inputFilePaths, outputFilePath)
