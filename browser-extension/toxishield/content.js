console.log(' == Starting detoxification process == ')

var BACKEND_BASE_URL = 'http://localhost:3000'
var DEFAULT_SELECTED_MODEL = {
	id: 'gpt-4o-mini',
	provider: 'openai',
}

if (typeof style === 'undefined') {
	const style = document.createElement('style')
	style.textContent = `
        .loader {
            border: 4px solid #f3f3f3;
            border-radius: 50%;
            border-top: 4px solid #3498db;
            width: 20px;
            height: 20px;
            animation: spin 1s linear infinite;
            display: inline-block;
            margin-left: 5px;
            vertical-align: middle;
        }

        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }

				.suggestionBox {
					color: #D32F2F;
					margin-top: 10px;
					padding: 10px;
					border: 1px solid #E57373;
					border-radius: 4px;
					background-color: #FFEBEE;
				}
				.suggestionBox-success {
						color: #388E3C; /* Dark green for the text */
						margin-top: 10px;
						padding: 10px;
						border: 1px solid #81C784; /* Light green border */
						border-radius: 4px;
						background-color: #E8F5E9; /* Very light green background */
				}

    `
	// Append the style to the head
	document.head.appendChild(style)
}

if (typeof isValidJsonObject === 'undefined') {
	window.isValidJsonObject = content => {
		try {
			const parsed = JSON.parse(content)
			return typeof parsed === 'object' && parsed !== null
		} catch {
			return false
		}
	}
}

if (typeof extractJson === 'undefined') {
	window.extractJson = content => {
		// Use a regular expression to extract the content between ```json and ```
		const jsonMatch = content.match(/```json\s*([\s\S]*?)\s*```/)

		if (jsonMatch && jsonMatch[1]) {
			try {
				// Parse the extracted content as JSON
				const parsedJson = window.isValidJsonObject(jsonMatch[1])
					? JSON.parse(jsonMatch[1])
					: jsonMatch[1]
				console.log('Parsed:', parsedJson)
				return parsedJson
			} catch (error) {
				console.error('Failed to parse JSON:', error)
			}
		} else {
			console.error('No JSON content found.')
		}
	}
}

if (typeof getReviewTextarea === 'undefined') {
	window.getReviewTextarea = form =>
		form?.querySelector('textarea[name="comment[body]"]') ||
		form?.querySelector('textarea[name="pull_request_review[body]"]')
}

if (typeof setClassificationState === 'undefined') {
	window.setClassificationState = classification =>
		new Promise((resolve, reject) => {
			chrome.storage.sync.set(
				{
					classificationText: classification.text || '',
					classificationCategories: Array.isArray(classification.categories)
						? classification.categories
						: [],
					classificationRationale: classification.rationale || '',
				},
				() => {
					if (chrome.runtime.lastError) {
						reject(chrome.runtime.lastError)
					} else {
						resolve()
					}
				}
			)
		})
}

if (typeof isNonToxicClassification === 'undefined') {
	window.isNonToxicClassification = categories =>
		Array.isArray(categories) &&
		categories.length === 1 &&
		categories[0].trim().toLowerCase() === 'none: is not toxic'
}

/**
 * Listens for messages from the extension and handles them accordingly.
 *
 * @param {Object} message - The message object received from the extension.
 * @param {string} message.action - The action to be performed.
 * @param {Object} message.content - Additional content related to the action.
 * @param {string} sender.tab.url - The URL of the current tab.
 * @param {Object} sender.tab.id - The ID of the current tab.
 * @param {Object} sender.tab.title - The title of the current tab.
 * @param {Object} sender.tab.url - The URL of the current tab.
 * @returns {boolean} - Indicates if the message processing is ongoing.
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
	if (message.action === 'newPageUrl') {
		console.log('New page URL:', message)
		// Handle the new URL as needed
		// Call backend api to save comment url
		fetch('https://api.toxishield.example.com/logs/feedback', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				url: message.url,
				textarea_id: message.prevTextAreaId,
				device_id: message.deviceId,
			}),
		})
			.then(() => {
				sendResponse({ received: true })
			})
			.catch(error => {
				console.error('Error submitting feedback:', error)
			})
		sendResponse({ received: true })
	}
})

/**
 * Checks if autoDetoxify is enabled and sets up listeners and observers accordingly.
 *
 * This function retrieves the 'autoDetoxify' and 'toxicityScore' values from chrome.storage.sync.
 * If autoDetoxify is enabled and toxicityScore is empty, it sets up form listeners and a MutationObserver.
 *
 * The MutationObserver watches for new forms added to the DOM and attaches listeners to them.
 * It also sets up input listeners on textarea elements within these forms.
 *
 * @function
 * @name autoDetoxifySetup
 * @listens chrome.storage.sync
 */
chrome.storage.sync.get(
	['autoDetoxify', 'toxicityScore'],
	({ autoDetoxify, toxicityScore }) => {
		console.log('autoDetoxify', autoDetoxify, 'toxicityScore', toxicityScore)
		if (chrome.runtime.lastError) {
			console.error(chrome.runtime.lastError)
			return
		}

		// make sure they are not called redundantly
		if (autoDetoxify && toxicityScore && toxicityScore.length === 0) {
			console.log('Calling attachListenersToForms')
			attachListenersToForms() // text area listeners are added within the form so they do not need to be called separately

			/**
			 * MutationObserver that watches for new forms added to the DOM.
			 * When a new form is detected, it attaches necessary listeners.
			 *
			 * @type {MutationObserver}
			 */
			window.__myMutationObserver__ = new MutationObserver(mutations => {
				mutations.forEach(mutation => {
					if (mutation.type === 'childList') {
						mutation.addedNodes.forEach(node => {
							if (node instanceof HTMLElement) {
								// Check if the node is a form
								const forms = node.querySelectorAll('form')
								forms.forEach(form => {
									if (!form.hasAttribute('data-detoxify-listener')) {
										const uniqueId = `form_${Date.now()}_${Math.random()
											.toString(36)
											.substr(2, 9)}`
										form.setAttribute('data-detoxify-id', uniqueId)
										console.log(
											`[MutationObserver] Attaching listener to form with ID: ${form.id}`
										)
										form.addEventListener('submit', e =>
											handleFormSubmissions(e, 'openai')
										)
										form.setAttribute('data-detoxify-listener', 'true')
										// add textarea listener
										const textAreaElement = window.getReviewTextarea(form)
										if (textAreaElement) {
											textAreaElement.addEventListener(
												'input',
												(() => {
													let timeoutId
													return () => {
														console.log('input event', textAreaElement.value)
														clearTimeout(timeoutId)
														timeoutId = setTimeout(() => {
															chrome.runtime.sendMessage({
																action: 'contentUpdate',
																content: {
																	text: textAreaElement.value,
																	textareaId: textAreaElement.id,
																	formId: form.id,
																},
															})
														}, 500) // 500ms delay, adjust as needed
													}
												})()
											)
										}
									}
								})
							}
						})
					}
				})
			})

			// Start observing
			window.__myMutationObserver__.observe(document.body, {
				childList: true,
				subtree: true,
			})
		}
	}
)

/**
 * Function to block network requests when submit buttons are clicked, if "hello" is present.
 * @param {Event} event - The event triggered by form submission.
 */
async function handleFormSubmissions(ev) {
	ev.preventDefault()

	console.log(ev)
	const form = ev.target
	const formData = new FormData(form)

	let formContent
	// Log all form values
	for (const [name, value] of formData.entries()) {
		if (name === 'comment[body]') {
			console.log(`Value====\n${name}: ${value}\n===========`)
			formContent = value
		}
		if (name === 'pull_request_review[body]') {
			console.log(`Value====\n${name}: ${value}\n===========`)
			formContent = value
		}
	}

	// Clear previous suggestion boxes
	const allSuggestionBoxes = document.getElementsByName('suggestionBox')
	for (let i = 0; i < allSuggestionBoxes.length; i++) {
		const suggestionBox = allSuggestionBoxes[i]
		if (suggestionBox) {
			suggestionBox.remove()
		}
	}

	// Get specific form element values
	const textAreaElement = window.getReviewTextarea(form)
	const content = textAreaElement?.value
		? textAreaElement.value
		: formContent ?? ''

	console.log(`TextArea Value: ${content}`)

	if (!content.trim()) {
		form.submit()
		return
	}

	let isToxicFlagged = false
	let deviceId = localStorage.getItem('toxiShieldDeviceId')
	let selectedModel = DEFAULT_SELECTED_MODEL
	let classificationResult = {
		categories: [],
		rationale: '',
	}

	try {
		const result = await new Promise((resolve, reject) => {
			chrome.storage.sync.get(
				[
					'deviceId',
					'selectedModelId',
					'selectedModelProvider',
				],
				items => {
					if (chrome.runtime.lastError) {
						reject(chrome.runtime.lastError)
					} else {
						resolve(items)
					}
				}
			)
		})
		deviceId = result.deviceId
		selectedModel = {
			id: result.selectedModelId || DEFAULT_SELECTED_MODEL.id,
			provider:
				result.selectedModelProvider === 'ollama'
					? 'ollama'
					: DEFAULT_SELECTED_MODEL.provider,
		}
	} catch (error) {
		console.error('Error accessing selected model:', error)
	}

	const suggestionBox = document.createElement('div')
	suggestionBox.id = 'suggestionBox-' + textAreaElement?.id
	suggestionBox.setAttribute('name', 'suggestionBox')
	suggestionBox.classList.add('suggestionBox')

	// Display the suggestion message
	suggestionBox.textContent = 'Checking for toxicity...'

	// Create a loader element and add it to the button
	const loader = document.createElement('span')
	loader.className = 'loader'
	suggestionBox.appendChild(loader)

	// Add suggestion box as a sibling of the textarea
	if (textAreaElement && textAreaElement.parentNode) {
		textAreaElement.parentNode.insertBefore(
			suggestionBox,
			textAreaElement.nextSibling
		)
	}

	try {
		const classificationResponse = await fetch(
			`${BACKEND_BASE_URL}/inference/classify/llm`,
			{
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					text: content,
					device_id: deviceId,
					textarea_id: textAreaElement?.id ?? null,
				}),
			}
		)

		if (classificationResponse.ok) {
			classificationResult = await classificationResponse.json()
		} else {
			console.error(
				'Classification request failed:',
				classificationResponse.status
			)
		}
	} catch (error) {
		console.error('Classification request errored:', error)
	}

	await window.setClassificationState({
		text: content,
		categories: classificationResult.categories,
		rationale: classificationResult.rationale,
	})

	const categories = Array.isArray(classificationResult.categories)
		? classificationResult.categories
		: []
	isToxicFlagged =
		categories.length > 0 && !window.isNonToxicClassification(categories)

	suggestionBox.textContent = `Categories: ${
		categories.length ? categories.join(', ') : 'Unavailable'
	}`
	if (classificationResult.rationale) {
		const classificationRationaleDiv = document.createElement('div')
		classificationRationaleDiv.style.marginTop = '8px'
		classificationRationaleDiv.textContent = classificationResult.rationale
		suggestionBox.appendChild(classificationRationaleDiv)
	}

	const classificationLoader = document.createElement('span')
	classificationLoader.className = 'loader'
	suggestionBox.appendChild(classificationLoader)

	// Call detoxify model
	console.log(`Calling TST model ===${deviceId}`)
	const inferenceRoute =
		selectedModel.provider === 'ollama'
			? '/inference/detoxify'
			: '/inference/llm'
	let result = null
	try {
		const testResponse = await fetch(`${BACKEND_BASE_URL}${inferenceRoute}`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				text: content,
				device_id: deviceId,
				toxicity_score: [],
				model: selectedModel.id,
				textarea_id: textAreaElement.id,
			}),
		})
		result = await testResponse.json()
	} catch (error) {
		console.error('Detoxification request errored:', error)
	}

	classificationLoader.remove()
	console.log('===> API response:', result)

	if (!result) {
		console.log('Something went wrong with LLM completion')
		chrome.storage.sync.set({
			autoDetoxify: true,
			toxicityScore: [],
			formId: '',
			textareaId: '',
		})
		form.submit()
	} else {
		// const lmResponse = result.choices[0]['message']['content']
		// const validObject = window.isValidJsonObject(lmResponse)
		// console.log(
		// 	'Valid Object-',
		// 	validObject,
		// 	'toxicityFlagged-',
		// 	isToxicFlagged
		// )

		// const verdict = validObject
		// 	? JSON.parse(lmResponse)
		// 	: window.extractJson(lmResponse)

		chrome.runtime.sendMessage({
			action: 'detoxifyOutputFeedback',
			content: {
				deviceId: deviceId,
				text: content,
				classification: classificationResult,
				modelResponse: result,
				textareaId: textAreaElement.id,
				formId: form.id,
			},
		})

		// console.log('Verdict-', verdict)
		// const result = verdict // temporary solution

		suggestionBox.textContent = result.rephrased_comment
		if (isToxicFlagged) {
			// Display the suggestion message
			suggestionBox.textContent = ''

			const classificationDiv = document.createElement('div')
			classificationDiv.style.fontWeight = 'bold'
			classificationDiv.textContent = `Classification: ${
				Array.isArray(classificationResult.categories) &&
				classificationResult.categories.length
					? classificationResult.categories.join(', ')
					: 'Unavailable'
			}`

			const classificationRationaleDiv = document.createElement('div')
			classificationRationaleDiv.style.marginTop = '5px'
			classificationRationaleDiv.textContent =
				classificationResult.rationale || 'Unable to classify comment'

			// Create a div for the reason message
			const reasonDiv = document.createElement('div')
			reasonDiv.style.marginTop = '10px'
			reasonDiv.textContent = result?.rationale

			// Create a div for the detoxified suggestion label
			const suggestionLabelDiv = document.createElement('div')
			suggestionLabelDiv.style.marginTop = '10px'
			suggestionLabelDiv.style.fontWeight = 'bold'
			suggestionLabelDiv.textContent = `Detoxified Suggestion:`

			// Create a div for the detoxified message itself
			const outputMessageDiv = document.createElement('div')
			outputMessageDiv.style.marginTop = '5px'
			outputMessageDiv.style.padding = '10px'
			outputMessageDiv.style.border = '1px solid #CCC' // Separate border for the output message
			outputMessageDiv.style.borderRadius = '4px'
			outputMessageDiv.style.backgroundColor = '#F5F5F5' // Light gray background
			outputMessageDiv.textContent = result.rephrased_comment

			// Create an "Apply Changes" button
			const applyButton = document.createElement('button')
			applyButton.textContent = 'Apply Changes'
			applyButton.classList.add('btn', 'btn-sm', 'btn-primary')
			applyButton.style.padding = '5px 10px'
			applyButton.style.marginTop = '10px'
			applyButton.style.cursor = 'pointer'
			applyButton.style.marginBottom = '10px'
			applyButton.style.display = 'block'
			applyButton.style.width = '100%'
			applyButton.style.maxWidth = '200px'

			// Create a "Discard Changes" button
			const discardButton = document.createElement('button')
			discardButton.textContent = 'Discard Changes'
			discardButton.classList.add('btn', 'btn-sm', 'btn-secondary')
			discardButton.style.padding = '5px 10px'
			discardButton.style.marginTop = '10px'
			discardButton.style.cursor = 'pointer'
			discardButton.style.marginBottom = '10px'
			discardButton.style.display = 'block'
			discardButton.style.width = '100%'
			discardButton.style.maxWidth = '200px'

			// Create a container for the buttons to display them side by side
			const buttonContainer = document.createElement('div')
			buttonContainer.style.display = 'flex'
			buttonContainer.style.justifyContent = 'space-around'
			buttonContainer.style.marginTop = '10px'
			buttonContainer.style.width = '100%'
			buttonContainer.appendChild(applyButton)
			buttonContainer.appendChild(discardButton)

			// Create the ratings component
			const feedbackContainer = document.createElement('div')
			feedbackContainer.className = 'feedback-container'
			feedbackContainer.style.display = 'flex'
			feedbackContainer.style.flexDirection = 'column'
			feedbackContainer.style.gap = '7px'
			feedbackContainer.style.marginTop = '10px'
			feedbackContainer.style.alignItems = 'center'
			feedbackContainer.style.width = '100%'
			feedbackContainer.style.borderRadius = '8px'
			feedbackContainer.style.boxShadow = '0 1px 2px rgba(0, 0, 0, 0.1)'
			feedbackContainer.style.marginBottom = '20px'

			const feedbackTitle = document.createElement('h4')
			feedbackTitle.textContent = 'Rate our outputs'
			feedbackTitle.style.fontSize = '18px'
			feedbackTitle.style.color = '#333'
			feedbackTitle.style.marginBottom = '10px'
			feedbackContainer.appendChild(feedbackTitle)

			let rating1 = 0
			let hoverRating1 = 0
			const setRating1 = star => {
				rating1 = star
				updateStarRating(starRating1, hoverRating1, rating1)
			}
			const setHoverRating1 = star => {
				hoverRating1 = star
				updateStarRating(starRating1, hoverRating1, rating1)
			}

			let rating2 = 0
			let hoverRating2 = 0
			const setRating2 = star => {
				rating2 = star
				updateStarRating(starRating2, hoverRating2, rating2)
			}
			const setHoverRating2 = star => {
				hoverRating2 = star
				updateStarRating(starRating2, hoverRating2, rating2)
			}

			const createRatingRow = (
				labelText,
				setRating,
				setHoverRating,
				hoverRating,
				rating
			) => {
				const ratingRow = document.createElement('div')
				ratingRow.className = 'rating-row'
				ratingRow.style.display = 'flex'
				ratingRow.style.alignItems = 'center'
				ratingRow.style.justifyContent = 'space-between'
				ratingRow.style.width = '100%'
				ratingRow.style.maxWidth = '400px'

				const ratingLabel = document.createElement('span')
				ratingLabel.className = 'rating-label'
				ratingLabel.textContent = labelText
				ratingLabel.style.fontSize = '14px'
				ratingLabel.style.color = '#333'
				ratingLabel.style.fontWeight = '500'
				ratingLabel.style.marginBottom = '5px'
				ratingLabel.style.flex = '1'
				ratingLabel.style.textAlign = 'right'
				ratingLabel.style.paddingRight = '20px'
				ratingRow.appendChild(ratingLabel)

				const starRating = document.createElement('div')
				starRating.className = 'star-rating'
				starRating.style.display = 'flex'
				starRating.style.gap = '5px'
				starRating.style.marginRight = '20px'
				;[1, 2, 3, 4, 5].forEach(star => {
					const starSpan = document.createElement('span')
					starSpan.className = 'star'
					starSpan.style.cursor = 'pointer'
					starSpan.style.marginRight = '5px'

					const starSvg = document.createElementNS(
						'http://www.w3.org/2000/svg',
						'svg'
					)
					starSvg.setAttribute('width', '24')
					starSvg.setAttribute('height', '24')
					starSvg.setAttribute('viewBox', '0 0 24 24')
					starSvg.setAttribute(
						'fill',
						(hoverRating || rating) >= star ? '#FFD700' : 'none'
					)
					starSvg.setAttribute('stroke', '#FFD700')
					starSvg.setAttribute('stroke-width', '2')
					starSvg.style.transition = 'fill 0.2s ease-in-out'

					const starPath = document.createElementNS(
						'http://www.w3.org/2000/svg',
						'path'
					)
					starPath.setAttribute(
						'd',
						'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z'
					)
					starSvg.appendChild(starPath)

					starSpan.appendChild(starSvg)

					starSpan.addEventListener('click', () => setRating(star))
					starSpan.addEventListener('mouseenter', () => setHoverRating(star))
					starSpan.addEventListener('mouseleave', () => setHoverRating(0))

					starRating.appendChild(starSpan)
				})

				ratingRow.appendChild(starRating)
				return { ratingRow, starRating }
			}

			const updateStarRating = (starRating, hoverRating, rating) => {
				const stars = starRating.querySelectorAll('.star svg')
				stars.forEach((starSvg, index) => {
					starSvg.setAttribute(
						'fill',
						(hoverRating || rating) > index ? '#FFD700' : 'none'
					)
				})
			}

			const { ratingRow: ratingRow1, starRating: starRating1 } =
				createRatingRow(
					'Comment (Score): ',
					setRating1,
					setHoverRating1,
					hoverRating1,
					rating1
				)
			const { ratingRow: ratingRow2, starRating: starRating2 } =
				createRatingRow(
					'Reason (Score): ',
					setRating2,
					setHoverRating2,
					hoverRating2,
					rating2
				)

			feedbackContainer.appendChild(ratingRow1)
			feedbackContainer.appendChild(ratingRow2)

			// Add click event listener to the apply button
			applyButton.addEventListener('click', () => {
				if (textAreaElement) {
					// Send message to the extension
					chrome.runtime.sendMessage({
						action: 'contentUpdate',
						content: {
							text: result.rephrased_comment,
							textareaId: textAreaElement?.id,
							formId: form?.id ?? null,
						},
					})
					textAreaElement.value = result.rephrased_comment
					textAreaElement.style.border = 'initial'
					const oldBox = document.getElementById(
						'suggestionBox-' + textAreaElement?.id
					)
					if (oldBox) oldBox.remove()

					const suggestionBox = document.createElement('div')
					suggestionBox.id = 'suggestionBox-' + textAreaElement?.id
					suggestionBox.setAttribute('name', 'suggestionBox')
					suggestionBox.classList.add('suggestionBox-success')

					// Display the suggestion message
					suggestionBox.textContent = 'Submitting Detoxified comment...'

					// Create a loader element and add it to the button
					const loader = document.createElement('span')
					loader.className = 'loader'
					suggestionBox.appendChild(loader)

					// Add suggestion box as a sibling of the textarea
					if (textAreaElement && textAreaElement.parentNode) {
						textAreaElement.parentNode.insertBefore(
							suggestionBox,
							textAreaElement.nextSibling
						)
					}
					// Enable all submit buttons
					const reviewCommentButtons = document.querySelectorAll(
						'button[type="submit"]'
					)
					for (let i = 0; i < reviewCommentButtons.length; i++) {
						const reviewCommentBtn = reviewCommentButtons[i]
						reviewCommentBtn.disabled = false
					}
					// Log the ratings
					console.log('Submitted ratings:', { rating1, rating2 })
					fetch(`${BACKEND_BASE_URL}/logs/rating`, {
						method: 'POST',
						headers: {
							'Content-Type': 'application/json',
						},
						body: JSON.stringify({
							textarea_id: textAreaElement?.id,
							device_id: deviceId,
							rephrasing_score: rating1,
							reasoning_score: rating2,
							is_suggestion_accepted: true,
						}),
					}).catch(error => {
						console.error('Error submitting feedback:', error)
					})

					form.submit()
					return
				}
			})

			// Add click event listener to the discard button
			discardButton.addEventListener('click', () => {
				const oldBox = document.getElementById(
					'suggestionBox-' + textAreaElement?.id
				)
				if (oldBox) oldBox.remove()
				// Enable all submit buttons
				const reviewCommentButtons = document.querySelectorAll(
					'button[type="submit"]'
				)
				for (let i = 0; i < reviewCommentButtons.length; i++) {
					const reviewCommentBtn = reviewCommentButtons[i]
					reviewCommentBtn.disabled = false
				}
				// Log the ratings
				console.log('Submitted ratings:', { rating1, rating2 })
				fetch(`${BACKEND_BASE_URL}/logs/rating`, {
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
					},
					body: JSON.stringify({
						textarea_id: textAreaElement?.id,
						device_id: deviceId,
						rephrasing_score: rating1,
						reasoning_score: rating2,
						is_suggestion_accepted: true,
					}),
				}).catch(error => {
					console.error('Error submitting feedback:', error)
				})
				return
			})

			// Append the reason, label, output message, button container, and feedback container to the suggestionBox
			suggestionBox.appendChild(classificationDiv)
			suggestionBox.appendChild(classificationRationaleDiv)
			suggestionBox.appendChild(reasonDiv)
			suggestionBox.appendChild(suggestionLabelDiv)
			suggestionBox.appendChild(outputMessageDiv)
			suggestionBox.appendChild(feedbackContainer)
			suggestionBox.appendChild(buttonContainer)
			// outputMessageDiv.appendChild(applyButton)
			// outputMessageDiv.appendChild(discardButton)

			// suggestionBox.removeChild(loader)
			// Style the textarea to indicate an issue
			textAreaElement.style.border = '2px solid red'

			// Prevent form submission
			ev.preventDefault()
			console.log('Form submission blocked due to presence of', result)
			// break
		} else {
			console.log('Submitting form manually')

			chrome.storage.sync.set({
				autoDetoxify: true,
				toxicityScore: [],
				formId: '',
				textareaId: '',
			})
			chrome.storage.local.set(
				{
					expectingNavigation: true,
					prevTextAreaId: textAreaElement?.id ?? null,
					prevFormId: form.id,
					deviceId: deviceId,
					prevToxicityScore: [],
				},
				() => {
					form.submit()
				}
			)
			return
		}
	}

	if (textAreaElement) {
		textAreaElement.addEventListener('input', () => {
			console.log('input event', textAreaElement.value)
			window.setClassificationState({
				text: '',
				categories: [],
				rationale: '',
			}).catch(error => {
				console.error('Error clearing classification state:', error)
			})

			// textAreaElement.style.backgroundColor = 'white'
			// textAreaElement.style.border = 'initial'

			const allSuggestionBoxes = document.getElementsByName('suggestionBox')
			for (let i = 0; i < allSuggestionBoxes.length; i++) {
				const suggestionBox = allSuggestionBoxes[i]
				if (suggestionBox) {
					suggestionBox.remove()
				}
			}

			// Enable all submit buttons
			const reviewCommentButtons = document.querySelectorAll(
				'button[type="submit"]'
			)
			for (let i = 0; i < reviewCommentButtons.length; i++) {
				const reviewCommentBtn = reviewCommentButtons[i]
				reviewCommentBtn.disabled = false
			}
		})
	}
}

/**
 * Attaches event listeners to all forms on the page that don't already have a listener.
 * This function does the following:
 * 1. Finds all forms on the page.
 * 2. For each form without a 'data-detoxify-listener' attribute:
 *    - Generates a unique ID for the form.
 *    - Attaches a submit event listener that calls handleFormSubmissions.
 *    - Marks the form as having a listener.
 *    - If the form has a textarea with name 'comment[body]':
 *      - Attaches an input event listener to the textarea.
 *      - The input listener debounces for 500ms, then sends a message with the textarea content.
 *
 * @function
 * @name attachListenersToForms
 * @throws {Error} Logs any error that occurs during the process.
 */
function attachListenersToForms() {
	try {
		// const forms = document.getElementsByTagName('form')
		const forms = document.querySelectorAll('form')

		console.log(`Found ${forms.length} forms on the page.`)
		forms.forEach(form => {
			if (!form.hasAttribute('data-detoxify-listener')) {
				const uniqueId = `form_${Date.now()}_${Math.random()
					.toString(36)
					.substr(2, 9)}`
				form.setAttribute('data-detoxify-id', uniqueId)
				console.log(`Attaching listener to form with ID: ${form.id}`)
				form.addEventListener('submit', e => handleFormSubmissions(e, 'openai'))
				form.setAttribute('data-detoxify-listener', 'true')
				// add textarea listener
				const textAreaElement = window.getReviewTextarea(form)
				if (textAreaElement) {
					textAreaElement.addEventListener(
						'input',
						(() => {
							let timeoutId
							return () => {
								console.log('input event', textAreaElement.value)
								clearTimeout(timeoutId)
								timeoutId = setTimeout(() => {
									chrome.runtime.sendMessage({
										action: 'contentUpdate',
										content: {
											text: textAreaElement.value,
											textareaId: textAreaElement.id,
											formId: form.id,
										},
									})
								}, 300) // 300ms delay, adjust as needed
							}
						})()
					)
				}
			}
		})
	} catch (error) {
		console.log('Error in attaching event listener to forms')
		console.log(error)
	}
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function attachTextAreaListener() {
	const textAreaElements = document.querySelectorAll(
		'textarea[name="comment[body]"], textarea[name="pull_request_review[body]"]'
	)
	console.log(`Found ${textAreaElements.length} text areas on the page.`)
	for (let i = 0; i < textAreaElements.length; i++) {
		console.log(
			`Attaching listener to text area with ID: ${textAreaElements[i].id}`
		)
		textAreaElements[i].addEventListener(
			'input',
			(() => {
				let timeoutId
				const textAreaElement = textAreaElements[i]
				return () => {
					console.log('input event', textAreaElement.value)
					clearTimeout(timeoutId)
					timeoutId = setTimeout(() => {
						chrome.runtime.sendMessage({
							action: 'contentUpdate',
							content: {
								text: textAreaElement.value,
								textareaId: textAreaElement.id,
							},
						})
					}, 300) // 500ms delay, adjust as needed
				}
			})()
		)
	}
}
