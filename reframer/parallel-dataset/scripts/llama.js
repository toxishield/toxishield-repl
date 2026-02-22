import {
	BedrockRuntimeClient,
	InvokeModelCommand,
} from '@aws-sdk/client-bedrock-runtime'

// import AnthropicBedrock from '@anthropic-ai/bedrock-sdk'
import config from './config.js'
import csv from 'csv-parser'
import fs from 'fs'
import readline from 'readline'
import { exit } from 'process'

const client = new BedrockRuntimeClient({
	region: 'us-east-1',
})
// const client = new AnthropicBedrock({
// 	// Authenticate by either providing the keys below or use the default AWS credential providers, such as
// 	// using ~/.aws/credentials or the "AWS_SECRET_ACCESS_KEY" and "AWS_ACCESS_KEY_ID" environment variables.
// 	awsAccessKey: config.aws.accessKey,
// 	awsSecretKey: config.aws.secret,

// 	// Temporary credentials can be used with awsSessionToken.
// 	// Read more at https://docs.aws.amazon.com/IAM/latest/UserGuide/id_credentials_temp.html.
// 	// awsSessionToken: '<session_token>',

// 	// awsRegion changes the aws region to which the request is made. By default, we read AWS_REGION,
// 	// and if that's not present, we default to us-east-1. Note that we do not read ~/.aws/config for the region.
// 	awsRegion: 'us-east-1',
// })

async function detoxify(toxic_text) {
	try {
		// Define the user message to send.
		const userMessage = `Based on the definition, and the example rules given, Rephrase the given code-review comment [ delimited by --- ] to remove any TOXICITY, without changing the meaning of the code change suggestions. Please return a Only a Valid JSON with the following keys: 'output_message', 'toxicity_score', 'rationale'\n---${toxic_text}---\nMake sure to double check whether you output is just a json and is parsable.`

		const systemPrompt = `You are an expert open-source repository maintainer. You are given a guideline to follow so you can identify whether a given code-review comment is toxic or not. Rephrase the given code-review comment to remove any TOXICITY, without changing the meaning of the code change suggestions.
    ---
    Definition of Toxic Code Review: 

    An SE conversation will be considered as toxic, if it includes any of the following: i) offensive name calling, ii) insults, iii) threats, iv) personal attacks, v) flirtations, vi) reference to sexual activities, and vii) swearing or cursing.

    It contains disrespectful or rude comments that make a participant to leave the discussion forum. or contains threat, offensive call, insulting language or mockery, harassment, bullying, griefing (i.e, constantly making other players annoyed), and trolling or sexually expletive words that are not suitable for a professional environment. 

    Various antisocial behaviors fit inside the Toxicity umbrella such as hate speech, trolling, flaming, harassment, arrogance, entitlement, and cyber-bullying.

    It Contains Destructive criticism: Negative feedback which is nonspecific and is delivered in a harsh or sarcastic tone, includes threats, or attributes poor task performance to flaws of the individual.
    ---
    Some examples based on the above definition:
    Rule 1: If a text includes profane or curse words it would be marked as ‘toxic’.
    Rationale: Profanities are the most common sources of online toxicities.
    Example: fuck! Consider it done!.
    ###
    Rule 2: If a text includes an acronym, that generally refers to expletive or swearing, it would be marked as ‘toxic’.
    Rationale: Sometimes people use acronyms of profanities, which are equally toxic as their expanded form.
    Example: WTF are you doing!
    ###
    Rule 3: Insulting remarks regarding another person or entities would be marked as ‘toxic’.
    Rationale: Insulting another developer may create a toxic environment and should not be encouraged.
    Example: ...shut up, smartypants.
    ###
    Rule 4: Attacking a person’s identity (e.g., race, religion, national- ity, gender or sexual orientation) would be marked as ‘toxic’.
    Rationale: Identity attacks are considered toxic among all categories of on- line conversations.
    Example: Stupid fucking superstitious Christians.
    ###
    Rule 5: Aggressive behavior or threatening another person or a community would be marked as ‘toxic’.
    Rationale: Aggregations or threats may stir hostility between two developers and force the recipients to leave the community.
    Example: yeah, but I’d real ly give a lot for an opportunity to punch them in the face.
    ###
    Rule 6: Both implicit or explicit References to sexual activities would be marked as ‘toxic’.
    Rationale: Implicit or explicit references to sexual activities may make some developers, particularly females, uncomfortable and make them leave a conversation.
    Example: This code makes me so horny. It’s beautiful.
    ###
    Rule 7: Flirtations would be marked as ‘toxic’.
    Rationale: Flirtations may also make a developer uncomfortable and make a recipient avoid the other person during future collaborations
    Example: I really miss you my girl .
    ###
    Rule 8: If a demeaning word (e.g., ‘dumb’, ‘stupid’, ‘idiot’, ‘ignorant’) refers to either the writer him/herself or his/her work, the sentence would not be marked as ‘toxic’, if it does not fit any of the first seven rules.
    Rationale: It is common in SE community to use those word for expressing their own mistakes. In those cases, the use of those toxic words to them- selves or their does not make toxic meaning. While such texts are un- professional [59], those do not de- grade future communication or collaboration.
    Example: I’m a fool and didn’t get the point of the de-increment. It makes sense now.
    ###
    Rule 9: A sentence, that does not fit rules 1 through 8, would be marked as ‘non-toxic’.
    Rationale: General non-toxic comments.
    Example: I think Resource With- Props should be there instead of GenericRe- source.
    ---
    - For the code-review comment that is toxic, please rephrase it to make it professional & non-toxic, and give a reasoning/rationale (in less than 15 words) for the rephrased comment.
    - DO NOT alter any code segments, code suggestions or any reference to the code. 
    - Only alter the tone of the comment to make it professional & non-toxic, and paste in the code portions exactly as it is. 
    - DO NOT rephrase if the comment is not toxic. Finally, please also give the comment a toxicity score between 1 to 10 (10 being the most toxic). 
    - Please return ONLY a VALID Json with the following keys: 'output_message', 'toxicity_score', 'rationale'`

		// Embed the message in Llama 3's prompt format.
		const prompt = `
		<|begin_of_text|>
		<|start_header_id|>system<|end_header_id|>
		${systemPrompt}
		<|start_header_id|>user<|end_header_id|>
		${userMessage}
		<|eot_id|>
		<|start_header_id|>assistant<|end_header_id|>
		`

		const payload = {
			prompt: prompt,
			max_gen_len: 512,
			temperature: 0.5,
		}
		const command = new InvokeModelCommand({
			body: JSON.stringify(payload),
			accept: 'application/json',
			modelId: 'meta.llama3-70b-instruct-v1:0',
		})

		// Decode the native response body.
		/** @type {{ generation: string }} */
		// const nativeResponse = JSON.parse(new TextDecoder().decode(response.body))

		const response = await client.send(command)

		// Assuming `response` is the Uint8ArrayBlobAdapter(250) [Uint8Array] shown above

		// Step 1: Convert Uint8Array to String
		const decoder = new TextDecoder('utf-8')
		const responseString = decoder.decode(response.body)

		// Step 2: Parse the String as JSON
		const jsonResponse = JSON.parse(responseString)

		// Now you can access the data fields in jsonResponse
		// console.log(jsonResponse)
		// const message = jsonResponse.outputs[0].text.trim()
		return { ...jsonResponse }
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

function cleanAndParseJson(inputString) {
	// try {
	// 	// Step 1: Trim whitespace
	// 	let cleanedJson = rawJson.trim()

	// 	// Step 2 & 3: This is a simplistic approach and might not work in all cases,
	// 	// especially when single quotes are used within strings. A more robust solution
	// 	// might be required for complex JSON strings.
	// 	cleanedJson = cleanedJson.replace(/'/g, '"')

	// 	// Step 4: Remove trailing commas (simple cases)
	// 	cleanedJson = cleanedJson.replace(/,\s*}/g, '}').replace(/,\s*]/g, ']')

	// 	// Attempt to parse
	// 	const parsedJson = JSON.parse(cleanedJson)
	// 	return parsedJson
	// } catch (error) {
	// 	console.error('Failed to parse JSON:', error)
	// 	// Handle the error or return a fallback
	// 	return null
	// }
	// Step 1: Remove leading and trailing whitespace characters
	let cleanedString = inputString.trim()

	// Step 2: Remove everything before the first occurrence of '{ "output_message"'
	const startIndex = cleanedString.indexOf('"output_message"')
	if (startIndex !== -1) {
		cleanedString = cleanedString.substring(startIndex)
	}
	cleanedString = '{ ' + cleanedString
	// Step 3: Replace escape sequences
	cleanedString = cleanedString.replace(/\\t/g, '')
	cleanedString = cleanedString.replace(/\\n/g, '')
	cleanedString = cleanedString.replace(/\\r/g, '')

	// Step 4: Replace actual tab and newline characters
	cleanedString = cleanedString.replace(/\n/g, '')
	cleanedString = cleanedString.replace(/\r/g, '')
	cleanedString = cleanedString.replace(/\t/g, '')

	// Step 5: Remove excess whitespace between JSON keys and values
	cleanedString = cleanedString.replace(/\s*:\s*/g, ':')
	cleanedString = cleanedString.replace(/\s*,\s*/g, ',')

	// Step 6: Ensure proper JSON formatting
	cleanedString = cleanedString.replace(/,\s*}/g, '}') // Remove trailing commas

	// Step 7: Parse the cleaned string into JSON
	try {
		const jsonObject = JSON.parse(cleanedString)
		return jsonObject
	} catch (error) {
		console.error('Invalid JSON string:', error)
		return null
	}
}

async function main() {
	// Read from csv file in data directory
	// Input and output file paths
	const inputFilePath = './data/new-dataset-toxic.csv'
	const outputFilePath = './data/llama/llama3-70B-instruct-out.csv'
	const uniqueDelim = '${$=$]$'
	// Write header to output file
	fs.writeFileSync(
		outputFilePath,
		`row${uniqueDelim}comment_id${uniqueDelim}toxic${uniqueDelim}non_toxic${uniqueDelim}toxicity_score${uniqueDelim}rationale${uniqueDelim}usage\n`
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
				// if row less than 1998, skip
				// if (i < 6000) {
				// 	continue
				// }
				// if (i > 6000) {
				// 	break
				// }
				if (i > 49 && i % 100 === 0) {
					console.log('Sleeping for 90 seconds...')
					sleepSync(30000 + (i / 1000) * 1000)
				} else {
					if (i % 5 === 0) sleepSync(1200)
				}
				try {
					let res = await detoxify(row.Text)
					if (!res) {
						console.log(
							`Error processing row ${i + 1}, will sleep and retry...`
						)
						sleepSync(90000)
						res = await detoxify(row.Text)
						if (!res) {
							console.log('Error processing row:', row.CommentID)
							continue
						}
					}
					// console.log(res.out)
					let message = cleanAndParseJson(res.generation)
					// const message = res.generation
					console.log(message)
					if (!message) {
						message = {
							output_message: res.generation,
							toxicity_score: 5,
							rationale: 'N/A',
						}
					}

					// const message = res.out
					console.log(`Row[${i + 1}]: ${row.CommentID} processed successfully.`)
					console.log(
						`\nRow: ${row.CommentID}\nToxic: ${row.Text}\nNon-Toxic: ${message.output_message}\nUsage: ${res.prompt_token_count}|${res.generation_token_count}\n----------------------------------------------\n`
					)
					// Write transformed row to output file
					const transformedRow = {
						header0: i + 1,
						header1: row.CommentID,
						header2: row.Text,
						header3: message.output_message,
						header4: message.toxicity_score,
						header5: message.rationale,
						header6: `input_token=${res.prompt_token_count}|output_token=${res.generation_token_count}`,
					}
					const csvRow = `${transformedRow.header0}${uniqueDelim}${transformedRow.header1}${uniqueDelim}${transformedRow.header2}${uniqueDelim}${transformedRow.header3}${uniqueDelim}${transformedRow.header4}${uniqueDelim}${transformedRow.header5}${uniqueDelim}${transformedRow.header6}\n`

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

// detoxify(
// 	'I am a fool and did not get the point of the de-increment. It makes sense now.'
// ).then(console.log)
