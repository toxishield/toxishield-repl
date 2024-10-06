import axios from 'axios'
import { openai } from './config-global'
import { ChatCompletion, OpenAIBody, OpenaiPrompt } from './types'

export const isValidJsonObject = (content: string) => {
	try {
		const parsed = JSON.parse(content)
		return typeof parsed === 'object' && parsed !== null
	} catch {
		return false
	}
}

const chatCompletion = async (
	data: OpenAIBody,
	// metadata?: Record<string, unknown>,
	log = true
): Promise<ChatCompletion | null> => {
	try {
		const start = performance.now() // Start the timer
		const url = '/v1/chat/completions'
		const res = await axios.post<ChatCompletion>(
			`${openai.baseUrl}${url}`,
			data,
			{
				headers: {
					'Content-Type': 'application/json',
					Authorization: `Bearer ${openai.apiKey}`,
				},
			}
		)
		// res.data
		const end = performance.now() // End the timer

		const duration = (end - start) / 1000.0 // Calculate the duration in milliseconds
		console.log(duration)
		if (log) {
			// Destructure to remove 'messages'
			const { messages, ...modelConfig } = data
			const content = res.data.choices[0]['message']['content']
			console.log(messages, modelConfig, content)

			// Write to Database
			// 	await gptOutputQuery.logOutput({
			// 		model: data.model,
			// 		messages: messages,
			// 		response_format: data.response_format,
			// 		model_config_full: modelConfig,
			// 		run_duration_secs: duration,
			// 		response_full: res,
			// 		response_finish_reason: res.choices[0]['finish_reason'],
			// 		response_content: isValidJsonObject(content)
			// 			? JSON.parse(content)
			// 			: content,
			// 		response_tool_calls: res.choices[0]['message']['tool_calls'] || null,
			// 		response_usage: res.usage,
			// 		response_model: res.model,
			// 		metadata,
			// 	})
		}

		return res.data
	} catch (error) {
		console.log('Failed to call openai')
		console.log(error)
		return null
	}
}

export interface DetoxificationResponse {
	reason: string[]
	toxicity_score: number
	output_message: string
}

export const prompt = (text: string): OpenaiPrompt[] => [
	{
		role: 'system',
		content: `You are an expert open-source repository maintainer. You are given a guideline to follow so you can identify whether a given code-review comment is toxic or not. 
    Let's think step-by-step and reason through the given code-review comment based on the instructions below to remove any TOXICITY, without changing the meaning of the code change suggestions.
    ---
    Definition of Toxic Code Review: 

    An SE conversation will be considered as toxic, if it includes any of the following: i) offensive name calling, ii) insults, iii) threats, iv) personal attacks, v) flirtations, vi) reference to sexual activities, and vii) swearing or cursing.

    It contains disrespectful or rude comments that make a participant to leave the discussion forum. or contains threat, offensive call, insulting language or mockery, harassment, bullying, griefing (i.e, constantly making other players annoyed), and trolling or sexually expletive words that are not suitable for a professional environment. 

    Various antisocial behaviors fit inside the Toxicity umbrella such as hate speech, trolling, flaming, harassment, arrogance, entitlement, and cyber-bullying.

    It Contains Destructive criticism: Negative feedback which is nonspecific and is delivered in a harsh or sarcastic tone, includes threats, or attributes poor task performance to flaws of the individual.
    ---
    Instructions based on the above definition:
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
    
    Please return a valid Json with the following keys: 
    "reason": string[], //A step-by-step detailed explanation of your thinking for the given code review on whether or not it is toxic and how it was detoxified without changing the original meaning.
    "toxicity_score": number //(between 0 to 10 - 0 being non-toxic and 10 being highly toxic)
    "output_message": string //Detoxified version of the given message. if the message is not toxic based on your reasoning, return the same message as provided in the input
    `,
	},
	{
		role: 'user',
		content: text,
	},
]

const detoxifyText = async (text: string) => {
	console.log(prompt, text)
	const completion = await chatCompletion({
		// model: 'gpt-4o',
		model: 'gpt-3.5-turbo-1106',
		response_format: { type: 'json_object' },
		messages: prompt(text),
		temperature: 0,
	})

	return completion
}

export default {
	chatCompletion,
	isValidJsonObject,
	detoxifyText,
}
