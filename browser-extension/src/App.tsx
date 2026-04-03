import { useEffect, useState } from 'react'
import './App.css'
import { inference } from './util/inference.js'

interface ToxicityState {
	text: string
	data: (string | number)[][]
	latency: number
}

function App() {
	const [enabled, setEnabled] = useState(false)
	const [copySuccess, setCopySuccess] = useState(false)
	const [deviceId, setDeviceId] = useState('')
	const [toxicity, setToxicity] = useState<ToxicityState>({
		text: '',
		data: [],
		latency: 0,
	})

	const generateDeviceId = () => {
		const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
		let result = ''
		for (let i = 0; i < 12; i++) {
			result += chars.charAt(Math.floor(Math.random() * chars.length))
		}
		return result.slice(0, 6) + result.slice(6)
	}

	const resetSyncState = (autoDetoxify: boolean) => {
		chrome.storage.sync.set({
			autoDetoxify,
			toxicityScore: [],
			formId: '',
			textareaId: '',
			classificationText: '',
			classificationCategories: [],
			classificationRationale: '',
		})
	}

	const resetLocalState = () => {
		setToxicity({
			text: '',
			data: [],
			latency: 0,
		})
	}

	const stopMonitoring = async () => {
		setEnabled(false)
		resetSyncState(false)
		resetLocalState()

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

				if (window?.__myMutationObserver__) {
					window.__myMutationObserver__.disconnect()
				}

				removeAllEventListeners('form')
				removeAllEventListeners(
					'textarea[name="comment[body]"], textarea[name="pull_request_review[body]"]'
				)
			},
		})
	}

	useEffect(() => {
		const storedDeviceId = localStorage.getItem('toxiShieldDeviceId')
		if (storedDeviceId) {
			setDeviceId(storedDeviceId)
			chrome.storage.sync.set({
				deviceId: storedDeviceId,
			})
		} else {
			const newDeviceId = generateDeviceId()
			localStorage.setItem('toxiShieldDeviceId', newDeviceId)
			setDeviceId(newDeviceId)
			chrome.storage.sync.set({
				deviceId: newDeviceId,
			})
		}

		chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })

		chrome.storage.sync.get(['autoDetoxify'], result => {
			setEnabled(Boolean(result.autoDetoxify))
			if (!result.autoDetoxify) {
				resetLocalState()
			}
		})

		const handleTabUpdated = async (
			tabId: number,
			_info: chrome.tabs.TabChangeInfo,
			tab: chrome.tabs.Tab
		) => {
			if (!tab.url) return

			const url = new URL(tab.url)
			if (url.origin === 'https://github.com') {
				await chrome.sidePanel.setOptions({
					tabId,
					path: 'index.html',
					enabled: true,
				})
				return
			}

			await chrome.sidePanel.setOptions({
				tabId,
				enabled: false,
			})
			setEnabled(false)
			resetSyncState(false)
			resetLocalState()
		}

		chrome.tabs.onUpdated.addListener(handleTabUpdated)

		return () => {
			chrome.tabs.onUpdated.removeListener(handleTabUpdated)
		}
	}, [])

	useEffect(() => {
		const messageListener = async (message, _sender, sendResponse) => {
			if (message.action === 'forwardContentUpdate') {
				try {
					const content = message.content.text
					const result = await inference(content)
					setToxicity({
						text: content,
						data: result.result_list,
						latency: result.duration,
					})

					sendResponse({
						forwardContentUpdate: true,
						senderMetadata: message.content,
						duration: result.duration,
						result_list: result.result_list,
						text: content,
					})

					chrome.runtime.sendMessage({
						action: 'toxicityScore',
						content: {
							forwardContentUpdate: true,
							senderMetadata: message.content,
							duration: result.duration,
							result_list: result.result_list,
							text: content,
						},
					})
				} catch (error) {
					console.error('Inference failed', error)
				}
			}

			if (message.action === 'getDeviceId') {
				sendResponse({
					deviceId,
				})
			}

			if (message.action === 'tabUpdated') {
				await stopMonitoring()
			}
		}

		chrome.runtime.onMessage.addListener(messageListener)

		return () => {
			chrome.runtime.onMessage.removeListener(messageListener)
		}
	}, [deviceId])

	const onHighlighClick = async () => {
		setEnabled(true)
		resetSyncState(true)
		resetLocalState()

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
				setTimeout(() => setCopySuccess(false), 2000)
			},
			err => {
				console.error('Failed to copy: ', err)
			}
		)
	}

	return (
		<div className="detoxification-container">
			<h3>ToxiShield – Your Review Assistant</h3>
			{enabled ? (
				<div>
					<button className="monitoring-button" onClick={stopMonitoring}>
						Stop Scanning
					</button>
					<br />
					<br />
					{toxicity.text ? (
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
								<br />
								<div className="toxicity-bars">
									{Array.isArray(toxicity.data) &&
										toxicity.data.map((item, index) => (
											<div key={index} className="toxicity-bar">
												<div className="bar-label">{item[0]}</div>
												<div className="bar-container">
													<div
														className={`bar-fill ${String(item[0]).toLowerCase()}`}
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
				</div>
			) : (
				<>
					<p>Start monitoring your code review flow before posting comments.</p>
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
							<svg className="info-icon" viewBox="0 0 24 24" width="16" height="16">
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
	)
}

export default App
