import csv from 'csv-parser'
import fs from 'fs'

// Function to remove duplicates from an array of objects
function removeDuplicates(data) {
	const seen = new Set()
	console.log(data)
	return data.filter(item => {
		// const key = JSON.stringify(item)
		const key = item.Text
		// console.log(key)
		if (seen.has(key)) {
			console.log('Duplicate:', item.CommentID)
			// console.log(`---\n${JSON.stringify(item)}\n---`)
			return false
		} else {
			return seen.add(key)
		}
		// return seen.has(key) ? false : seen.add(key)
	})
}

// Read the CSV file and store the data
function readCSV(filePath) {
	return new Promise((resolve, reject) => {
		const results = []
		fs.createReadStream(filePath)
			// .pipe(csv({ separator: '${$=$]$' }))
			.pipe(csv())
			.on('data', data => results.push(data))
			.on('end', () => resolve(results))
			.on('error', error => reject(error))
	})
}

// Write the deduplicated data to a new CSV file
function writeCSV(filePath, data) {
	// const uniqueDelim = '${$=$]$'
	const uniqueDelim = ','

	const headers = Object.keys(data[0]).join(uniqueDelim) + '\n'
	const rows = data.map(row => Object.values(row).join(uniqueDelim)).join('\n')
	fs.writeFileSync(filePath, headers + rows)
}

// Main function to handle the deduplication process
async function deduplicateCSV(inputFilePath, outputFilePath) {
	try {
		const data = await readCSV(inputFilePath)
		const deduplicatedData = removeDuplicates(data)
		writeCSV(outputFilePath, deduplicatedData)
		console.log(`Duplicates removed and saved to '${outputFilePath}'.`)
	} catch (error) {
		console.error('Error processing CSV file:', error)
	}
}

// Replace with your file paths
// const inputFilePath = './data/ToxiCR-detoxified-dataset-full.csv'
const inputFilePath = './data/new-dataset-toxic.csv'
const outputFilePath = './data/new-dataset-toxic_deduplicated.csv'

deduplicateCSV(inputFilePath, outputFilePath)
