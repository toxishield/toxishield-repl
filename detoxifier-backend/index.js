require('dotenv').config()
const app = require('./src/app')
const sequelize = require('./src/config/database')
const logger = require('./src/utils/logger')

const port = process.env.PORT || 3000

async function startServer() {
	try {
		// Test database connection
		await sequelize.authenticate()
		logger.info('Database connection has been established successfully.')

		// Sync models with database (be cautious with this in production)
		// this command will create the tables in the database
		// await sequelize.sync({ alter: true, force: true })
		// logger.info('Database synchronized')

		// Start the server
		app.listen(port, () => {
			logger.info(`Server running on port ${port}`)
		})
	} catch (error) {
		logger.error('Unable to start the server:', error)
		process.exit(1)
	}
}

startServer()
