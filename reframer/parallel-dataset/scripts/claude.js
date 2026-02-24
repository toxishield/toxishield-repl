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

async function detoxify(toxic_text) {
	try {
		const message = await client.messages.create({
			// model: 'anthropic.claude-3-5-sonnet-20240620-v1:0',
			model: config.anthropic.model,
			max_tokens: 2500,
			system: `You are an expert open-source repository maintainer. You are given a guideline to follow so you can identify whether a given code-review comment is toxic or not. Rephrase the given code-review comment to remove any TOXICITY, without changing the meaning of the code change suggestions.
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
    - Please return a valid Json with the following keys: 'output_message', 'toxicity_score', 'rationale'`,
			messages: [
				{
					role: 'user',
					content: [
						{
							type: 'text',
							text: `Based on the definition, and the example rules given, Rephrase the given code-review comment [ delimited by --- ] to remove any TOXICITY, without changing the meaning of the code change suggestions. Please return a valid Json with the following keys: 'output_message', 'toxicity_score', 'rationale'.
            ---${toxic_text}---`,
						},
					],
				},
			],
		})
		console.log(' ========= MESSAGE =========')
		console.log(message)
		console.log(' ========= MESSAGE END =========')

		return { out: message.content[0].text, ...message }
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

async function main() {
	// Read from csv file in data directory
	// Input and output file paths
	// Input: toxic subset of the 38k detection dataset (see data/README.md)
	const inputFilePath = './data/new-dataset-toxic.csv'
	const outputFilePath = './data/out_6000_end.csv'
	const uniqueDelim = '${$=$]$'
	// Write header to output file
	fs.writeFileSync(
		outputFilePath,
		`row${uniqueDelim}comment_id${uniqueDelim}toxic${uniqueDelim}non_toxic${uniqueDelim}toxicity_score${uniqueDelim}rationale${uniqueDelim}claude_msg_id${uniqueDelim}usage\n`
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
					// if (i > 49 && i % 3000 === 0) {
				// 	console.log('Sleeping for 90 seconds...')
				// 	sleepSync(30000 + (i / 1000) * 1000)
				// }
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
					const message = JSON.parse(res.out)
					console.log(
						`Row[${i + 1}]: ${row.CommentID} processed successfully. |${
							res.id
						}|`
					)
					console.log(
						`\nRow: ${row.CommentID}\nToxic: ${row.Text}\nNon-Toxic: ${
							message.output_message
						}\nToxicity Score: ${message.toxicity_score}\nRationale: ${
							message.rationale
						}\nUsage: ${JSON.stringify(
							res.usage
						)}\n----------------------------------------------\n`
					)
					// Write transformed row to output file
					const transformedRow = {
						header0: i + 1,
						header1: row.CommentID,
						header2: row.Text,
						header3: message.output_message,
						header4: message.toxicity_score,
						header5: message.rationale,
						header6: res.id,
						header7: JSON.stringify(res.usage),
					}
					const csvRow = `${transformedRow.header0}${uniqueDelim}${transformedRow.header1}${uniqueDelim}${transformedRow.header2}${uniqueDelim}${transformedRow.header3}${uniqueDelim}${transformedRow.header4}${uniqueDelim}${transformedRow.header5}${uniqueDelim}${transformedRow.header6}${uniqueDelim}${transformedRow.header7}\n`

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
