// const express = require('express')
// const bodyParser = require('body-parser')
// const { Sequelize, DataTypes } = require('sequelize')
// const config = require('./src/utils/config')
// const { chatCompletion, ollamaInference } = require('./src/utils/inference')

// const app = express()
// const port = process.env.PORT || 3000

// app.use(bodyParser.json())
// app.use(express.json())

// // Database connection
// const sequelizeConnection = new Sequelize(
// 	config.postgres.database,
// 	config.postgres.user,
// 	config.postgres.password,
// 	{
// 		host: config.postgres.host,
// 		dialect: 'postgres',
// 		logging: (sql, timing) => {
// 			console.log(`[DB] Query Execution Time: ${timing} ms`, {
// 				query: sql,
// 				timing,
// 			})
// 		},
// 		benchmark: true,
// 		pool: {
// 			max: 5,
// 			min: 0,
// 			idle: 30000,
// 			acquire: 60000,
// 		},
// 		port: 5432,
// 		dialectOptions: {
// 			// Your pg options here
// 			ssl: {
// 				require: true,
// 				rejectUnauthorized: false,
// 			},
// 		},
// 	}
// )

// const testDbConnection = async () => {
// 	try {
// 		await sequelizeConnection.authenticate()
// 		// const { password, dialectModule, dialectModulePath, keepDefaultTimezone, ...config } = sequelizeConnection.config
// 		console.log('Database Connection has been established successfully...')
// 	} catch (error) {
// 		console.log('Unable to connect to the database:', error)
// 	}
// }

// // Define the model
// const ReviewLog = sequelizeConnection.define(
// 	'ReviewLog',
// 	{
// 		review_log_id: {
// 			type: DataTypes.INTEGER,
// 			primaryKey: true,
// 			autoIncrement: true,
// 			allowNull: false,
// 		},
// 		review: {
// 			type: DataTypes.TEXT,
// 			allowNull: false,
// 		},
// 		pull_request_id: {
// 			type: DataTypes.TEXT,
// 			allowNull: true,
// 		},
// 		deviceId: {
// 			type: DataTypes.TEXT,
// 			allowNull: true,
// 		},
// 		model: {
// 			type: DataTypes.STRING,
// 			allowNull: false,
// 		},
// 		model_config_full: {
// 			type: DataTypes.JSONB,
// 			allowNull: true,
// 		},
// 		response_format: {
// 			type: DataTypes.JSONB,
// 			allowNull: true,
// 		},
// 		run_duration_secs: {
// 			type: DataTypes.FLOAT,
// 			allowNull: true,
// 		},
// 		response_full: {
// 			type: DataTypes.JSONB,
// 			allowNull: true,
// 		},
// 		response_finish_reason: {
// 			type: DataTypes.STRING,
// 			allowNull: true,
// 		},
// 		response_content: {
// 			type: DataTypes.JSONB,
// 			allowNull: true,
// 		},
// 		response_usage: {
// 			type: DataTypes.JSONB,
// 			allowNull: true,
// 		},
// 		response_model: {
// 			type: DataTypes.STRING,
// 			allowNull: true,
// 		},
// 		evaluation_score: {
// 			type: DataTypes.FLOAT,
// 			defaultValue: 0,
// 			allowNull: true,
// 		},
// 		evaluation_remarks: {
// 			type: DataTypes.TEXT,
// 			allowNull: true,
// 		},
// 		evaluation_feedback: {
// 			type: DataTypes.TEXT,
// 			allowNull: true,
// 		},
// 		metadata: {
// 			type: DataTypes.JSONB,
// 			allowNull: true,
// 		},
// 		errors: {
// 			type: DataTypes.JSONB,
// 			allowNull: true,
// 		},
// 	},
// 	{
// 		tableName: 'review_logs',
// 		timestamps: true,
// 		paranoid: true,
// 	}
// )

// // Sync the model with the database
// // sequelizeConnection
// // 	.sync()
// // 	.then(() => console.log('Database synced'))
// // 	.catch(err => console.error('Error syncing database:', err))

// // status check
// app.get('/status', (req, res) => {
// 	res.json({ status: 'ok' })
// })

// // openai model
// app.post('/openai-complete', async (req, res) => {
// 	const { text } = req.body
// 	try {
// 		const start = performance.now() // Start the timer
// 		const response = await chatCompletion(text)
// 		const end = performance.now() // End the timer
// 		const duration = (end - start) / 1000 // Convert to seconds
// 		console.log(response)

// 		// save to database
// 		await ReviewLog.create({
// 			review: text,
// 			model: 'gpt-4o-2024-05-13',
// 			messages: text,
// 			response_format: { type: 'json_object' },
// 			response_full: response,
// 			response_content: response.choices[0].message.content,
// 			response_finish_reason: response.choices[0].finish_reason,
// 			response_model: response.choices[0].model,
// 			response_usage: response.usage,
// 			run_duration_secs: duration,
// 		})
// 		if (!response || !response.choices || response.choices.length === 0) {
// 			return res.status(500).json({ error: 'Invalid response from Model' })
// 		}
// 		let parsedContent
// 		try {
// 			parsedContent = JSON.parse(response.choices[0].message.content)
// 		} catch (error) {
// 			console.error('Error parsing Model response:', error)
// 			return res.status(500).json({ error: 'Invalid JSON response from Model' })
// 		}

// 		res.json(parsedContent)
// 	} catch (error) {
// 		console.log(error)
// 		res.status(500).json({ error: error.message })
// 	}
// })

// //detoxification model
// app.post('/detoxify', async (req, res) => {
// 	const { text, deviceId, pull_request_id } = req.body
// 	try {
// 		const start = performance.now() // Start the timer
// 		const response = await ollamaInference(text)
// 		const end = performance.now() // End the timer
// 		const duration = (end - start) / 1000 // Convert to seconds
// 		// console.log(response)

// 		// save to database
// 		await ReviewLog.create({
// 			review: text,
// 			deviceId: deviceId,
// 			pull_request_id: pull_request_id,
// 			model: 'gemm2:2b',
// 			model_config_full: {
// 				format: 'json',
// 				stream: false,
// 			},
// 			response_full: response,
// 			response_content: response.response,
// 			response_finish_reason: response.done_reason,
// 			response_format: { format: 'json' },
// 			response_usage: {
// 				total_duration: response.total_duration,
// 				load_duration: response.load_duration,
// 				prompt_eval_count: response.prompt_eval_count,
// 				prompt_eval_duration: response.prompt_eval_duration,
// 				eval_count: response.eval_count,
// 				eval_duration: response.eval_duration,
// 			},
// 			response_model: response.model,
// 			run_duration_secs: duration,
// 			metadata: null, // Add this field later
// 		})
// 		if (!response || !response.response || response.response.length === 0) {
// 			return res.status(500).json({ error: 'Invalid response from Model' })
// 		}

// 		let parsedContent
// 		try {
// 			parsedContent = JSON.parse(response.response)
// 		} catch (error) {
// 			console.error('Error parsing Model response:', error)
// 			return res.status(500).json({ error: 'Invalid JSON response from Model' })
// 		}

// 		res.json(parsedContent)
// 	} catch (error) {
// 		console.log(error)
// 		res.status(500).json({ error: error.message })
// 	}
// })

// const reviewLogsRouter = require('./src/routes/reviewLog')

// app.use('/logs', reviewLogsRouter)
// // Create
// // app.post('/items', async (req, res) => {
// // 	try {
// // 		const item = await ReviewLog.create(req.body)
// // 		res.status(201).json(item)
// // 	} catch (error) {
// // 		res.status(400).json({ error: error.message })
// // 	}
// // })

// // // Read (all)
// // app.get('/items', async (req, res) => {
// // 	try {
// // 		const items = await ReviewLog.findAll()
// // 		res.json(items)
// // 	} catch (error) {
// // 		res.status(500).json({ error: error.message })
// // 	}
// // })

// // // Read (one)
// // app.get('/items/:id', async (req, res) => {
// // 	try {
// // 		const item = await ReviewLog.findByPk(req.params.id)
// // 		if (item) {
// // 			res.json(item)
// // 		} else {
// // 			res.status(404).json({ error: 'ReviewLog not found' })
// // 		}
// // 	} catch (error) {
// // 		res.status(500).json({ error: error.message })
// // 	}
// // })

// // // Update
// // app.put('/items/:id', async (req, res) => {
// // 	try {
// // 		const item = await ReviewLog.findByPk(req.params.id)
// // 		if (item) {
// // 			await item.update(req.body)
// // 			res.json(item)
// // 		} else {
// // 			res.status(404).json({ error: 'ReviewLog not found' })
// // 		}
// // 	} catch (error) {
// // 		res.status(400).json({ error: error.message })
// // 	}
// // })

// // // Delete
// // app.delete('/items/:id', async (req, res) => {
// // 	try {
// // 		const item = await ReviewLog.findByPk(req.params.id)
// // 		if (item) {
// // 			await item.destroy()
// // 			res.status(204).end()
// // 		} else {
// // 			res.status(404).json({ error: 'ReviewLog not found' })
// // 		}
// // 	} catch (error) {
// // 		res.status(500).json({ error: error.message })
// // 	}
// // })

// app.listen(port, async () => {
// 	console.log(`Server running on port ${port}`)
// 	await testDbConnection()
// })

// module.exports = ReviewLog
