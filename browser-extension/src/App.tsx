import { useEffect, useState } from 'react'
// import { processResponse } from './logic'
// import BertModel from './bert/model'
import '@tensorflow/tfjs'
import * as toxicityClassifier from '@tensorflow-models/toxicity'
import './App.css'
import { inference } from './util/inference.js'

interface InferenceState {
	text: string
	data: string | number | (string | number)[][] | unknown[][]
	// latency: string | number | (string | number)[][] | unknown[][]
	latency: number
	predictions: ToxicityResults
	multiClassLatency: number
}

// Define the type for probabilities as a Float32Array
type Probabilities = Float32Array

// Define the structure of the result
interface Result {
	match: boolean
	probabilities: Probabilities
}

// Define the structure of each label and its corresponding results
interface LabelResult {
	label: string
	results: Result[]
}

// Define the overall structure, which is an array of LabelResult objects
type ToxicityResults = LabelResult[]

interface MultiClassInference {
	text: string
	data: ToxicityResults
	latency: string | number | (string | number)[][] | unknown[][]
}

function App() {
	// const [model, setModel] = useState<BertModel>()
	const [model, setModel] =
		useState<toxicityClassifier.ToxicityClassifier>(undefined)

	const [enabled, setEnabled] = useState(false)

	const [copySuccess, setCopySuccess] = useState(false)
	const [deviceId, setDeviceId] = useState('')
	const [toxicity, setToxicity] = useState<InferenceState>({
		text: '',
		data: [],
		predictions: [],
		multiClassLatency: 0.0,
		latency: 0.0,
	})
	const [multiClassInf, setInfer] = useState<MultiClassInference>({
		text: '',
		data: [],
		latency: 0.0,
	})

	const generateDeviceId = () => {
		const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
		let result = ''
		for (let i = 0; i < 12; i++) {
			result += chars.charAt(Math.floor(Math.random() * chars.length))
		}
		return result.slice(0, 6) + result.slice(6)
	}

	useEffect(() => {
		// Generate or retrieve device ID on component mount
		async function loadModel() {
			const threshold = 0.4

			try {
				const toxicModel = await toxicityClassifier.load(threshold, [
					'identity_attack',
					'insult',
					'obscene',
					'severe_toxicity',
					'sexual_explicit',
				])
				console.log('Loaded Model', toxicModel)
				setModel(toxicModel) // Assuming setModel is a state setter function
			} catch (error) {
				console.error('Failed to load toxicity model:', error)
			}
		}
		loadModel()
		const storedDeviceId = localStorage.getItem('toxiShieldDeviceId')
		if (storedDeviceId) {
			setDeviceId(storedDeviceId)
			chrome.storage.sync.set({
				deviceId: storedDeviceId,
			})
		} else {
			const newDeviceId = generateDeviceId()
			console.log(' ========= GENERATED NEW DEVICE ID ========= ')
			console.log(newDeviceId)
			localStorage.setItem('toxiShieldDeviceId', newDeviceId)
			setDeviceId(newDeviceId)
			chrome.storage.sync.set({
				deviceId: newDeviceId,
			})
		}
		chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })

		chrome.storage.sync.get(['autoDetoxify'], result => {
			console.log(
				'inside use effect of app.tsx: autoDetoxify?',
				result.autoDetoxify
			)
			setEnabled(result.autoDetoxify)
			if (!result.autoDetoxify) {
				setToxicity({
					text: '',
					data: [],
					predictions: [],
					multiClassLatency: 0.0,
					latency: 0.0,
				})
				setInfer({
					text: '',
					data: [],
					latency: 0.0,
				})
			}
		})

		chrome.tabs.onUpdated.addListener(
			async (
				tabId: number,
				info: chrome.tabs.TabChangeInfo,
				tab: chrome.tabs.Tab
			) => {
				if (!tab.url) return
				const url = new URL(tab.url)
				console.log('url', url)
				// Enables the side panel on github.com
				if (url.origin === 'https://github.com') {
					await chrome.sidePanel.setOptions({
						tabId,
						path: 'index.html',
						enabled: true,
					})
				} else {
					// Disables the side panel on all other sites
					await chrome.sidePanel.setOptions({
						tabId,
						enabled: false,
					})
					chrome.storage.sync.set({
						autoDetoxify: false,
						toxicityScore: [],
						formId: '',
						textareaId: '',
					})
					setEnabled(false)
					setToxicity({
						text: '',
						data: [],
						predictions: [],
						multiClassLatency: 0.0,
						latency: 0.0,
					})
					setInfer({
						text: '',
						data: [],
						latency: 0.0,
					})
				}
			}
		)
	}, [])

	useEffect(() => {
		// Add message listener
		const messageListener = async (message, sender, sendResponse) => {
			if (message.action === 'forwardContentUpdate') {
				// setContentFromPage(message.content.text)
				try {
					const content = message.content.text
					const sentences = [content]

					// `predictions` is an array of objects, one for each prediction head,
					// that contains the raw probabilities for each input along with the
					// final prediction in `match` (either `false` or `true`).
					// If neither prediction exceeds the threshold, `match` is `null`.
					const start = performance.now()

					const predictions = await model.classify(sentences)
					const duration = performance.now() - start

					console.log(predictions, duration)
					setInfer({
						text: content,
						data: predictions,
						latency: duration,
					})

					const result = await inference(content)

					console.log('Toxicity from BERT - onnix', result)
					// Extract the toxic_score from result.result_list
					const toxicScoreEntry = result.result_list.find(
						entry => entry[0] === 'toxic'
					)
					const toxicScore = (toxicScoreEntry ? toxicScoreEntry[1] : 0) / 100
					const avgDuration = (result.duration + duration) / 2
					console.log(
						`toxicScore: ${toxicScore} - ${avgDuration.toFixed(2)} ms`
					)

					if (toxicScore > 0.5) {
						setToxicity({
							text: content,
							data: result.result_list,
							latency: avgDuration,
							predictions: predictions,
							multiClassLatency: duration,
						})

						// check the other model's response also
						sendResponse({
							forwardContentUpdate: true,
							senderMetadata: message.content,
							predictions: predictions,
							multiClassLatency: duration,
							duration: avgDuration,
							result_list: result.result_list,
						})
						chrome.runtime.sendMessage({
							action: 'toxicityScore',
							content: {
								forwardContentUpdate: true,
								senderMetadata: message.content,
								predictions: predictions,
								multiClassLatency: duration,
								duration: avgDuration,
								result_list: result.result_list,
							},
						})
					} else {
						// Combine the toxic_score with the predictions value
						const maxProbability =
							Math.max(
								...predictions.map(pred => pred.results[0].probabilities[1]),
								toxicScore
							) * 100

						// Calculate the non-toxic score
						const nonToxicScore = 100 - maxProbability

						// Determine the order based on the greater value
						const updatedResultList =
							maxProbability > nonToxicScore
								? [
										['toxic', parseFloat(maxProbability.toFixed(2))],
										['non-toxic', parseFloat(nonToxicScore.toFixed(2))],
										// eslint-disable-next-line no-mixed-spaces-and-tabs
								  ]
								: [
										['non-toxic', parseFloat(nonToxicScore.toFixed(2))],
										['toxic', parseFloat(maxProbability.toFixed(2))],
										// eslint-disable-next-line no-mixed-spaces-and-tabs
								  ]

						setToxicity({
							text: content,
							data: updatedResultList,
							latency: avgDuration,
							predictions: predictions,
							multiClassLatency: duration,
						})

						// check the other model's response also
						sendResponse({
							forwardContentUpdate: true,
							senderMetadata: message.content,
							predictions: predictions,
							multiClassLatency: duration,
							duration: avgDuration,
							result_list: updatedResultList,
						})
						chrome.runtime.sendMessage({
							action: 'toxicityScore',
							content: {
								forwardContentUpdate: true,
								senderMetadata: message.content,
								predictions: predictions,
								multiClassLatency: duration,
								duration: avgDuration,
								result_list: updatedResultList,
							},
						})
					}
				} catch (error) {
					console.log('## Inference Failed')
					console.log(error)
				}
			}
			if (message.action === 'getDeviceId') {
				sendResponse({
					deviceId: deviceId,
				})
			}
			if (message.action === 'tabUpdated') {
				await stopMonitoring()
			}
			if (message.action === 'detoxifyOutputFeedback') {
				console.log(' ========= detoxifyOutputFeedback ========= ')
				console.log(message)
				// setDetoxifiedOutput(message.content)
				// setFeedbackSubmitted(false)
			}
		}

		chrome.runtime.onMessage.addListener(messageListener)

		// Cleanup listener on component unmount
		return () => {
			chrome.runtime.onMessage.removeListener(messageListener)
		}
	}, [model, deviceId])

	const onHighlighClick = async () => {
		setEnabled(true)
		chrome.storage.sync.set({
			autoDetoxify: true,
			toxicityScore: [],
			formId: '',
			textareaId: '',
		})
		setToxicity({
			text: '',
			data: [],
			predictions: [],
			multiClassLatency: 0.0,
			latency: 0.0,
		})
		setInfer({
			text: '',
			data: [],
			latency: 0.0,
		})
		const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
		chrome.scripting.executeScript({
			target: { tabId: tab.id || 0 },
			files: ['content.js'],
		})
	}

	const copyDeviceId = () => {
		navigator.clipboard.writeText(deviceId).then(
			() => {
				setCopySuccess(true)
				setTimeout(() => setCopySuccess(false), 2000) // Reset after 2 seconds
			},
			err => {
				console.error('Failed to copy: ', err)
			}
		)
	}

	const stopMonitoring = async () => {
		setEnabled(false)

		chrome.storage.sync.set({
			autoDetoxify: false,
			toxicityScore: [],
			formId: '',
			textareaId: '',
		})

		setToxicity({
			text: '',
			data: [],
			predictions: [],
			multiClassLatency: 0.0,
			latency: 0.0,
		})
		setInfer({
			text: '',
			data: [],
			latency: 0.0,
		})
		const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
		chrome.scripting.executeScript({
			target: { tabId: tab.id || 0 },
			func: () => {
				const removeAllEventListeners = (selector: string) => {
					const elements = document.querySelectorAll(selector)
					elements.forEach(element => {
						const clone = element.cloneNode(true)
						element?.parentNode?.replaceChild(clone, element)
					})
				}
				const disconnectAllMutationObservers = () => {
					// Disconnect the global mutation observer
					if (window?.__myMutationObserver__) {
						window.__myMutationObserver__.disconnect()
						console.log('Mutation observer disconnected')
					}
				}
				removeAllEventListeners('form')
				removeAllEventListeners('textarea[name="comment[body]"]')
				disconnectAllMutationObservers()
			},
		})
	}

	return (
		<>
			{!model ? (
				<div>Loading Model...</div>
			) : (
				<div className="detoxification-container">
					<h3>ToxiShield – Your Review Assistant</h3>
					{enabled ? (
						<div>
							<button className="monitoring-button" onClick={stopMonitoring}>
								Stop Scanning
							</button>
							<br />
							<br />
							{toxicity ? (
								<div className="toxicity-stats">
									<div className="stat-item">
										<h4>Toxicity</h4>
										<span style={{ marginBottom: '5px' }}>
											<span style={{ fontWeight: 'bold', marginBottom: '5px' }}>
												Evaluating:{' '}
											</span>
											{' ' + toxicity.text}
										</span>
										<br />
										<h5>
											{Array.isArray(multiClassInf.data) &&
												multiClassInf.data
													.filter(
														result =>
															result.results[0]?.match ||
															result.results[0]?.probabilities[1] > 0.1
													) // Only include results where match is true
													.map(item => {
														// Get the probability of the label being true (the second element in probabilities)
														const probability =
															item.results[0]?.probabilities[1]

														// Convert to percentage (multiply by 100)
														const percentage = (probability * 100).toFixed(1) // One decimal point

														// Return the formatted string
														return `${item.label} (${percentage}%)`
													})
													.join(' | ')}
										</h5>
										<br />
										<div className="toxicity-bars">
											{Array.isArray(toxicity.data) &&
												toxicity.data.map((item, index) => (
													<div key={index} className="toxicity-bar">
														<div className="bar-label">{item[0]}</div>
														<div className="bar-container">
															<div
																className={`bar-fill ${item[0].toLowerCase()}`}
																style={{ width: `${item[1]}%` }}
															></div>
														</div>
														<div className="bar-percentage">{item[1]}%</div>
													</div>
												))}
										</div>
									</div>
									<div className="stat-item latency">
										<span>
											Latency:{' '}
											<span className="latency-value">
												{toxicity.latency.toFixed(2)} ms
											</span>
										</span>
									</div>
								</div>
							) : null}
							{/* {!feedbackSubmitted ? (
								<div className="feedback-container">
									<h4>Rate our outputs</h4>
									<div className="rating-row">
										<span className="rating-label">Comment (Score): </span>
										<div className="star-rating">
											{[1, 2, 3, 4, 5].map(star => (
												<span
													key={star}
													className="star"
													onClick={() => setRating1(star)}
													onMouseEnter={() => setHoverRating1(star)}
													onMouseLeave={() => setHoverRating1(0)}
												>
													<svg
														width="24"
														height="24"
														viewBox="0 0 24 24"
														fill={
															(hoverRating1 || rating1) >= star
																? '#FFD700'
																: 'none'
														}
														// fill={rating >= star ? '#FFD700' : 'none'}
														stroke="#FFD700"
														strokeWidth="2"
													>
														<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
													</svg>
												</span>
											))}
										</div>
									</div>
									<div className="rating-row">
										<span className="rating-label">Reason (Score): </span>
										<div className="star-rating">
											{[1, 2, 3, 4, 5].map(star => (
												<span
													key={star}
													className="star"
													onClick={() => setRating2(star)}
													onMouseEnter={() => setHoverRating2(star)}
													onMouseLeave={() => setHoverRating2(0)}
												>
													<svg
														width="24"
														height="24"
														viewBox="0 0 24 24"
														fill={
															(hoverRating2 || rating2) >= star
																? '#FFD700'
																: 'none'
														}
														// fill={rating >= star ? '#FFD700' : 'none'}
														stroke="#FFD700"
														strokeWidth="2"
													>
														<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
													</svg>
												</span>
											))}
										</div>
									</div>
									<button className="submit-button" onClick={submitFeedback}>
										Submit
									</button>
								</div>
							) : null} */}
						</div>
					) : (
						<>
							<p>
								Start monitoring your code review toxicity levels automatically.
							</p>
							<button className="monitoring-button" onClick={onHighlighClick}>
								Start Toxicity Scan
							</button>
						</>
					)}
					<div className="device-id-container">
						<div className="device-id-wrapper">
							<div className="label-with-tooltip">
								<label htmlFor="device-id">Device ID</label>
								<div className="tooltip">
									<svg
										className="info-icon"
										viewBox="0 0 24 24"
										width="16"
										height="16"
									>
										<path
											fill="currentColor"
											d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"
										/>
									</svg>
									<span className="tooltiptext">
										This is your unique identifier for ToxiShield. It helps us
										understand your usage across sessions.
									</span>
								</div>
							</div>
							<div className="input-with-copy">
								<input type="text" id="device-id" value={deviceId} readOnly />
								<button
									className={`copy-button ${copySuccess ? 'success' : ''}`}
									aria-label="Copy device ID"
									onClick={copyDeviceId}
								>
									{copySuccess ? (
										<svg
											xmlns="http://www.w3.org/2000/svg"
											viewBox="0 0 24 24"
											fill="currentColor"
											width="18"
											height="18"
										>
											<path d="M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2z" />
										</svg>
									) : (
										<svg
											xmlns="http://www.w3.org/2000/svg"
											viewBox="0 0 24 24"
											fill="currentColor"
											width="18"
											height="18"
										>
											<path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z" />
										</svg>
									)}
								</button>
							</div>
						</div>
					</div>
				</div>
			)}
		</>
	)
}

export default App
