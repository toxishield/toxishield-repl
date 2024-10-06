type Content = Array<TextContent | ImageContent>

interface TextContent {
	type: 'text'
	text: string
}

interface ImageContent {
	type: 'image_url'
	image_url: {
		url: string
		detail?: string
	}
}

export interface OpenaiPrompt {
	role: 'system' | 'user' | 'assistant'
	content: string | Content
}

export interface OpenAIBody {
	model: string
	response_format?: { type: string }
	messages: OpenaiPrompt[]
	temperature?: number
	top_p?: number
	frequency_penalty?: number
	presence_penalty?: number
	tool_choice?: string
	max_tokens?: number
	tools?: string[]
	stop?: string[]
}

// Create a new interface that excludes 'messages'
export type OpenAIConfig = Omit<OpenAIBody, 'messages'>

export interface ChatCompletion {
	id: string
	object: string
	created: number
	model: string
	choices: Choice[]
	usage: Usage
	system_fingerprint: string
}

export interface Choice {
	index: number
	message: Message
	logprobs?: string
	finish_reason: string
}

export interface ToolCall {
	id: string
	type: string
	function: {
		name: string
		arguments: string
	}
}

export interface Message {
	role: string
	content: string
	tool_calls: ToolCall[]
}

export interface Usage {
	prompt_tokens: number
	completion_tokens: number
	total_tokens: number
}
