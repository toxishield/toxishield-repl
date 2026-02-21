import fs from 'fs'
import readline from 'readline'
import path from 'path'

// Function to split a large JSONL file into smaller files
async function splitJsonlFile(inputFilePath, outputFilePath) {
	const linesPerFile = 650
	console.log('writing to:' + outputFilePath)
	const outputStream = fs.createWriteStream(outputFilePath)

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
			const chunkoutputFilePath = path.join(
				path.dirname(inputFilePath),
				`gpt-4o-mini-ft-test_${++fileCount}.jsonl`
			)
			currentOutputStream = fs.createWriteStream(chunkoutputFilePath)
			console.log(`Writing to file: ${chunkoutputFilePath}`)
		}

		let parallelRes = JSON.parse(line)
		console.log(`[${lineCount}]=>${parallelRes.messages[1].content}`)

		const transformedLine = {
			custom_id: (lineCount + 1).toString(),
			method: 'POST',
			url: '/v1/chat/completions',
			body: {
				model:
					'ft:gpt-4o-mini-2024-07-18:YOUR_ORG:toxishield-rephraser:YOUR_JOB_ID',
				response_format: { type: 'json_object' },
				messages: [
					{
						role: 'system',
						content: `You are ToxiShield, an extremely friendly code review translator who makes toxic comments polite while preserving meaning. Think step by step and rephrase the given comment based on the Instructions:\n- Analyze the comment to understand all possible rationale why it may be toxic.\n- Rephrase to make the comment professional & non-toxic, with a summarized rationale (under 15 words)\n- DO NOT alter any code segments, suggestions or references to the code.\n- Skip rephrasing if the comment isn't toxic.\n- Finally,⁠ return a valid Json with the following keys:'rephrased_comment': string,'rationale': string`,
					},
					{ role: 'user', content: parallelRes.messages[1].content },
				],
				max_tokens: 3000,
			},
		}

		currentOutputStream.write(JSON.stringify(transformedLine) + '\n')

		outputStream.write(JSON.stringify(transformedLine) + '\n')

		lineCount++
		// if (lineCount > 0) {
		// 	break
		// }
	}
	inputStream.close()

	if (currentOutputStream) {
		currentOutputStream.end()
	}

	console.log(`Processing completed. Created ${lineCount} lines.`)
}

// Example usage:
// const inputFilePath =
// 	'./teacher-gpt-4o-05-13-10k-input-output-cleaned-train.jsonl' // works with train

const inputFilePath =
	'./teacher-gpt-4o-05-13-10k-input-output-cleaned-test.jsonl'

const outputFilePath = './ft-gpt-4o-mini-2024-07-18-toxishield-test-final.jsonl' // Replace with your file path

splitJsonlFile(inputFilePath, outputFilePath)
