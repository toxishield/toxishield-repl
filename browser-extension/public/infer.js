chrome.storage.sync.get(['toxicityScore', 'formId', 'textareaId'], result => {
	console.log('Result', JSON.stringify(result), 'score', result.toxicityScore)
	if (result.toxicityScore && result.textareaId) {
		const element = document.getElementById(result.textareaId)

		if (element && result.toxicityScore) {
			try {
				const score = result.toxicityScore[0]?.[1]
				const label = result.toxicityScore[0]?.[0]
				if (typeof score === 'number' && score > 50 && label === 'toxic') {
					element.style.border = '2px solid red'
				} else {
					element.style.border = 'initial'
				}
			} catch (error) {
				console.error('Error accessing toxicity score:', error)
			}
		}
	} else {
		console.log('Either toxicityScore or formId is missing')
	}
})
