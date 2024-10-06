import fs from 'fs'
import OpenAI from 'openai'

const openai = new OpenAI({
	apiKey:
		'sk-svcacct-7Pz8aqrF2lG9ebCOxDtCFklvbTjb--0uMJFpjBzBAx7djzKBAn_w5XXFh-vT3BlbkFJcZSV1MZUVclppaKMifWrxJz3UvcSgx_vTl6DJb2qcbxdv-I_an1rqNxpHUgA',
})

async function uploadFile(idx) {
	const file = await openai.files.create({
		file: fs.createReadStream(`./data/embedding_part_${idx}.jsonl`),
		purpose: 'batch',
	})
	console.log(file)
	return file
}

async function createBatch(file_id) {
	const batch = await openai.batches.create({
		input_file_id: file_id,
		endpoint: '/v1/chat/completions',
		completion_window: '24h',
	})
	return batch
}

async function main() {
	const part = 21
	console.log('Starting for part:' + part)
	const file = await uploadFile(part)
	const batch = await createBatch(file.id)
	console.log(batch)
	// const batchStatus = await openai.batches.retrieve(
	// 	'batch_OjUHobqziFTegFBGMhgI6xUb'
	// )
	// console.log(JSON.stringify(batchStatus, null, 2))
	// const batches = await openai.batches.list()
	// console.log(batches)
}

main()

// batched completed
// 'batch_NLlFd3jhEJyBXaE9xOY6beGM'
// 'batch_TirsZXoqyYup4C3dyloPWehe'
