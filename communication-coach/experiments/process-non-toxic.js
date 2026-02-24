import fs from 'fs'
import readline from 'readline'

// Configure input and output files
const inputFile = './data/600-random-nontoxic-from-38k.txt'
const outputFile = './data/600-non-toxic.csv'

// Create read stream and readline interface
const fileStream = fs.createReadStream(inputFile)
const rl = readline.createInterface({
	input: fileStream,
	crlfDelay: Infinity,
})

// Create write stream and write CSV header
const writeStream = fs.createWriteStream(outputFile)
writeStream.write('id,text,final_label,final_binary_label\n')

// Process each line
rl.on('line', line => {
	// Here you can process each line as needed
	// For example, splitting the line or extracting data
	const column1 = '999' + Math.floor(Math.random() * 1000000) // generate random ID
	const column2 = line
	const column3 = 'None: Is not toxic'
	const column4 = 0

	// Write to CSV file
	writeStream.write(`${column1},${column2},${column3},${column4}\n`)
})

// Handle end of file
rl.on('close', () => {
	writeStream.end()
	console.log('Processing complete!')
})

// Handle errors
rl.on('error', err => {
	console.error('Error reading file:', err)
})

writeStream.on('error', err => {
	console.error('Error writing file:', err)
})
