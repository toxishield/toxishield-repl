/** */
// /*global BigInt */
// /*global BigInt64Array */
import { loadTokenizer } from './bert_tokenizer.ts'
import ort from 'onnxruntime-web'
// import * as wasmFeatureDetect from 'wasm-feature-detect'

//Setup onnxruntime
// const ort = require('onnxruntime-web')

//requires Cross-Origin-*-policy headers https://web.dev/coop-coep/

// const simdResolver = wasmFeatureDetect.simd().then(simdSupported => {
//     console.log("simd is supported? "+ simdSupported);
//     if (simdSupported) {
//       ort.env.wasm.numThreads = 3;
//       ort.env.wasm.simd = true;
//     } else {
//       ort.env.wasm.numThreads = 1;
//       ort.env.wasm.simd = false;
//     }
// });
// */

const tokenizer = loadTokenizer()

const EMOJI_DEFAULT_DISPLAY = [
	['non-toxic', 0],
	['toxic', 0],
]

const EMOJIS = ['non-toxic', 'toxic']

const options = {
	executionProviders: ['wasm'],
	graphOptimizationLevel: 'all',
}

var downLoadingModel = true

// const model = './classifier_int8.onnx'

// const session = ort.InferenceSession.create(model, options)
// session.then(() => {
// 	downLoadingModel = false
// 	//warmup the VM
// 	for (var i = 0; i < 10; i++) {
// 		console.log('Inference warmup ' + i)
// 		lm_inference('this is a warmup inference')
// 	}
// })
class InferenceSessionSingleton {
	static instance = null

	constructor() {
		if (InferenceSessionSingleton.instance) {
			return InferenceSessionSingleton.instance
		}

		this.model = './bert-base/classifier_int8.onnx'
		// this.model = './bert-base/classifier.onnx'
		this.session = null
		this.downLoadingModel = true

		this.initializeSession()

		InferenceSessionSingleton.instance = this
	}

	async initializeSession() {
		try {
			this.session = ort.InferenceSession.create(this.model, options)
			this.downLoadingModel = false
			// Warmup the VM
			for (let i = 0; i < 5; i++) {
				console.log('Inference warmup ' + i)
				this.inference('this is a warmup inference')
			}
		} catch (error) {
			console.error('Error initializing the inference session:', error)
		}
	}

	async inference(input) {
		// Implement the inference logic here
		// console.log('Performing inference on:', input)
		const output = await this.session.then(s => {
			return s.run(input, ['output_0'])
		})
		return output
	}

	static getInstance() {
		if (!InferenceSessionSingleton.instance) {
			InferenceSessionSingleton.instance = new InferenceSessionSingleton()
		}
		return InferenceSessionSingleton.instance
	}
}

const inferenceSession = InferenceSessionSingleton.getInstance()

function isDownloading() {
	return downLoadingModel
}

function sortResult(a, b) {
	if (a[1] === b[1]) {
		return 0
	} else {
		return a[1] < b[1] ? 1 : -1
	}
}

function sigmoid(t) {
	return 1 / (1 + Math.pow(Math.E, -t))
}

function create_model_input(encoded) {
	var input_ids = new Array(encoded.length + 2)
	var attention_mask = new Array(encoded.length + 2)
	var token_type_ids = new Array(encoded.length + 2)
	input_ids[0] = BigInt(101)
	attention_mask[0] = BigInt(1)
	token_type_ids[0] = BigInt(0)
	var i = 0
	for (; i < encoded.length; i++) {
		input_ids[i + 1] = BigInt(encoded[i])
		attention_mask[i + 1] = BigInt(1)
		token_type_ids[i + 1] = BigInt(0)
	}
	input_ids[i + 1] = BigInt(102)
	attention_mask[i + 1] = BigInt(1)
	token_type_ids[i + 1] = BigInt(0)
	const sequence_length = input_ids.length
	input_ids = new ort.Tensor('int64', BigInt64Array.from(input_ids), [
		1,
		sequence_length,
	])
	attention_mask = new ort.Tensor('int64', BigInt64Array.from(attention_mask), [
		1,
		sequence_length,
	])
	token_type_ids = new ort.Tensor('int64', BigInt64Array.from(token_type_ids), [
		1,
		sequence_length,
	])
	return {
		input_ids: input_ids,
		attention_mask: attention_mask,
		token_type_ids: token_type_ids,
	}
}

export async function lm_inference(text) {
	try {
		const encoded_ids = await tokenizer.then(t => {
			return t.tokenize(text)
		})
		if (encoded_ids.length === 0) {
			return { duration: 0, result_list: EMOJI_DEFAULT_DISPLAY }
		}
		// console.log('Encoded ID:', encoded_ids)
		const start = performance.now()
		const model_input = create_model_input(encoded_ids)
		// Usage
		// const session = inferenceSession.session
		// const output = await session.then(s => {
		// 	console.log('session', s)
		// 	return s.run(model_input, ['output_0'])
		// })
		const output = await inferenceSession.inference(model_input)
		const duration = performance.now() - start
		// console.log('output', output)
		const probs = output['output_0'].data
			.map(sigmoid)
			.map(t => Math.floor(t * 100))
		const result = []
		for (var i = 0; i < EMOJIS.length; i++) {
			const t = [EMOJIS[i], probs[i]]
			result[i] = t
		}
		result.sort(sortResult)
		console.log(result)

		const result_list = []
		// result_list.push(['Emotion', 'Score'])
		for (i = 0; i < result.length; i++) {
			result_list.push(result[i])
		}
		return { duration, result_list }
	} catch (e) {
		console.log(e)
		return { duration: 0, result_list: EMOJI_DEFAULT_DISPLAY }
	}
}

export let inference = lm_inference
export let columnNames = EMOJI_DEFAULT_DISPLAY
export let modelDownloadInProgress = isDownloading
