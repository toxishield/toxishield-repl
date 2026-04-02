chrome.runtime.onInstalled.addListener(() => {
	console.log('Extension installed!')
})

// Fire alarms to cleanup listeners
// chrome.alarms.onAlarm.addListener(alarm => {
// 	console.log('Alarm fired:', alarm.name)
// })

// chrome.alarms.create('myAlarm', { periodInMinutes: 5 })

// background.js
chrome.runtime.onInstalled.addListener(() => {
	function generateDeviceId() {
		const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
		let result = ''
		for (let i = 0; i < 12; i++) {
			result += chars.charAt(Math.floor(Math.random() * chars.length))
		}
		return result.slice(0, 6) + result.slice(6)
	}
	if (chrome.storage && chrome.storage.local) {
		chrome.storage.local.get('toxiShieldDeviceId', result => {
			const storedDeviceId = result.toxiShieldDeviceId
			if (!storedDeviceId) {
				const newDeviceId = generateDeviceId()
				console.log(' ========= GENERATED NEW DEVICE ID ========= ')
				console.log(newDeviceId)
				chrome.storage.local.set({ toxiShieldDeviceId: newDeviceId }, () => {
					chrome.storage.sync.set({
						autoDetoxify: false,
						deviceId: newDeviceId,
						selectedModelId: 'gpt-4o-mini',
						selectedModelProvider: 'openai',
						toxicityScore: [],
						formId: '',
						textareaId: '',
						classificationText: '',
						classificationCategories: [],
						classificationRationale: '',
					})
				})
			} else {
				chrome.storage.sync.set({
					autoDetoxify: false,
					deviceId: storedDeviceId,
					selectedModelId: 'gpt-4o-mini',
					selectedModelProvider: 'openai',
					toxicityScore: [],
					formId: '',
					textareaId: '',
					classificationText: '',
					classificationCategories: [],
					classificationRationale: '',
				})
			}
			console.log(
				'Detoxify Comments extension installed with default settings. DeviceID:' +
					storedDeviceId
			)
		})
	} else {
		chrome.storage.sync.set({
			autoDetoxify: false,
			selectedModelId: 'gpt-4o-mini',
			selectedModelProvider: 'openai',
			toxicityScore: [],
			formId: '',
			textareaId: '',
			classificationText: '',
			classificationCategories: [],
			classificationRationale: '',
		})
		console.log('Error finding deviceId in storage')
	}
})

chrome.sidePanel
	.setPanelBehavior({ openPanelOnActionClick: true })
	.catch(error => console.error(error))

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
	if (changeInfo.status === 'complete') {
		console.log('Tab listener', tab, changeInfo)
		if (tab.url && tab.url.includes('github.com')) {
			chrome.storage.local.get(
				[
					'expectingNavigation',
					'prevTextAreaId',
					'prevFormId',
					'prevToxicityScore',
					'deviceId',
				],
				result => {
					if (result.expectingNavigation) {
						chrome.storage.local.set({ expectingNavigation: false }, () => {
							chrome.tabs.sendMessage(
								tabId,
								{
									action: 'newPageUrl',
									url: tab.url,
									deviceId: result.deviceId,
									prevTextAreaId: result.prevTextAreaId,
									prevFormId: result.prevFormId,
									prevToxicityScore: result.prevToxicityScore,
								},
								() => {
									if (chrome.runtime.lastError) {
										// Handle error, possibly retry
										console.error(chrome.runtime.lastError)
									}
								}
							)
						})
					}
				}
			)
			chrome.storage.sync.set({
				autoDetoxify: false,
				toxicityScore: [],
				formId: '',
				textareaId: '',
				classificationText: '',
				classificationCategories: [],
				classificationRationale: '',
			})
			console.log('Tab updated.')
			// chrome.sidePanel.setOptions({
			// 	tabId,
			// 	path: 'index.html',
			// 	enabled: true,
			// })

			// chrome.scripting.executeScript({
			// 	target: { tabId: tabId },
			// 	files: ['content.js'],
			// })
			//turn off all event listeners
		} else {
			console.log("Restarting the extension's state if tab changed")
			chrome.runtime.sendMessage({
				action: 'tabUpdated',
				content: {
					autoDetoxify: false,
					toxicityScore: [],
					formId: '',
					textareaId: '',
					classificationText: '',
					classificationCategories: [],
					classificationRationale: '',
				},
			})
		}
	}
})

chrome.tabs.onActivated.addListener(activeInfo => {
	chrome.tabs.get(activeInfo.tabId, tab => {
		if (tab.url.includes('github.com')) {
			// Show the side panel on GitHub
			chrome.sidePanel.setOptions({
				tabId: activeInfo.tabId,
				path: 'index.html', // Path to your side panel HTML file
				enabled: true,
			})
		} else {
			// Hide the side panel on other sites
			chrome.sidePanel.setOptions({
				tabId: activeInfo.tabId,
				enabled: false,
			})
		}
	})
})

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
	console.log('Received message:', request)
	if (request.action === 'contentUpdate') {
		chrome.runtime.sendMessage({
			action: 'forwardContentUpdate',
			content: request.content,
		})
		sendResponse({ received: true }) // sending response
		return true // By returning true from the listener, you indicate that you will send a response asynchronously.
	}
	if (request.action === 'getRedirectedUrl') {
		console.log('getRedirectedUrl')
		chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
			sendResponse({ url: tabs[0].url })
		})
		return true // This keeps the message channel open for the async response
	}
	if (request.action === 'toxicityScore') {
		const response = request.content
		chrome.storage.sync
			.set({
				toxicityScore: response.result_list,
				predictions: response.predictions,
				formId: response.senderMetadata.formId,
				textareaId: response.senderMetadata.textareaId,
			})
			.then(() => chrome.tabs.query({ active: true, currentWindow: true }))
			.then(tabs => {
				if (tabs.length > 0) {
					return chrome.scripting.executeScript({
						target: { tabId: tabs[0].id },
						files: ['infer.js'],
					})
				} else {
					throw new Error('No active tab found')
				}
			})
			.catch(error => console.error('Error:', error))
		return true
	}
})
