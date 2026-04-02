const { Sequelize } = require('sequelize')
const logger = require('../utils/logger')

const sequelize = new Sequelize(
	process.env.DB_NAME,
	process.env.DB_USER,
	process.env.DB_PASSWORD,
	{
		host: process.env.DB_HOST,
		port: Number(process.env.DB_PORT || 5432),
		dialect: 'postgres',
		logging: (sql, timing) =>
			logger.debug(`[DB] Query Execution Time: ${timing} ms - Query: ${sql}`, {
				query: sql,
				timing,
			}),
		pool: {
			max: 5,
			min: 0,
			idle: 30000,
			acquire: 60000,
		},
		dialectOptions:
			process.env.DB_SSL === 'true'
				? {
						ssl: {
							require: true,
							rejectUnauthorized: false,
						},
					}
				: {},
	}
)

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
module.exports = sequelize
