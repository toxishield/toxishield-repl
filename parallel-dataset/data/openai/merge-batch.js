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
	'batch_NLlFd3jhEJyBXaE9xOY6beGM_output.jsonl',
	'batch_TirsZXoqyYup4C3dyloPWehe_output.jsonl',
	'batch_hxaqr9R3RuPXeeo6UKlEsCrA_output.jsonl',
	'batch_slo7NqhviVxQ5dASlfrK3FIR_output.jsonl',
	'batch_Ff0x9FiCqCFjmewvMcksJ9CK_output.jsonl',
	'batch_bVntktp1gAstRmodH41Tw5Te_output.jsonl',
	'batch_manpRWDJ1MV50FDPSR0R66BF_output.jsonl',
	'batch_OjUHobqziFTegFBGMhgI6xUb_output.jsonl',
	'batch_x3YoMPG5TID2yt3BM7l6Z4Md_output.jsonl',
	'batch_SyLHu9ZnoEbjngeB5ntmvIP7_output.jsonl',
	'batch_YrqgOC9in52L70XS9TfUcpK2_output.jsonl',
	'batch_cDM0WiSSlxMEZLPJMvcGOa3J_output.jsonl',
	'batch_f8HfHx3JCkn4mdcFvuOL2kGZ_output.jsonl',
	'batch_WXKqjmrIJBTPAxZoufQrNbF9_output.jsonl',
	'batch_WPKhVqpsLJQCwhpzHwwCp1Mr_output.jsonl',
	'batch_zyPIRAS59kMPQ16e0ofgaEhI_output.jsonl',
	'batch_c1WpZ7RRBaYvLDaU51jY2tuJ_output.jsonl',
	'batch_41Dc7wTQ9TwvC6ci7R93hk10_output.jsonl',
	'batch_RlZrZ8ebpjcf2IrkoSw8z0hv_output.jsonl',
	'batch_mljYrBKct8Hsb99x87WlPCMA_output.jsonl',
	'batch_x5XxUDFVv7xppKZbZA3ZR9s8_output.jsonl',
]

const outputFilePath = 'Detoxified-10k-gpt-4o-2024-05-13-full.jsonl' // Specify the output file path
combineJsonlFiles(inputFilePaths, outputFilePath)
