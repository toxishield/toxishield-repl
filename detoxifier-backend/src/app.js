require('dotenv').config()
const cors = require('cors')
const express = require('express')
const bodyParser = require('body-parser')
const reviewLogsRouter = require('./routes/reviewLog')
const errorHandler = require('./middleware/errorHandler')
const inferenceRouter = require('./routes/inference')
const logger = require('./utils/logger')

const app = express()

// Allow requests from specific origin (in your case 'https://github.com')
// app.use(
// 	cors({
// 		origin: 'https://github.com', // Allow only GitHub in this case
// 	})
// )
// app.use(
// 	cors({
// 		origin: 'https://github.com', // Allow only GitHub in this case
// 		allowedHeaders: [
// 			'Sec-CH-UA',
// 			'Sec-CH-UA-Mobile',
// 			'Sec-CH-UA-Platform',
// 			'Sec-Fetch-Dest',
// 			'Sec-Fetch-Mode',
// 			'Sec-Fetch-Site',
// 			'User-Agent',
// 			'Content-Type',
// 			'Authorization',
// 		],
// 	})
// )
app.use(cors()) // This will allow requests from any domain (NOT recommended for production)

app.use(bodyParser.json())
app.use(express.json())

app.use('/logs', reviewLogsRouter)
app.use('/inference', inferenceRouter)
app.use('/status', (req, res) => {
	// res.send('OK')
	logger.debug(`Ping from status API`)
	res.status(200).json({ message: 'success' })
})

app.use(errorHandler)

module.exports = app
