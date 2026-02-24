const { DataTypes } = require('sequelize')
const sequelize = require('../config/database')

const ReviewLog = sequelize.define(
	'ReviewLog',
	{
		review_log_id: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true,
			allowNull: false,
		},
		review: {
			type: DataTypes.TEXT,
			allowNull: false,
		},
		pull_request_comment_id: {
			type: DataTypes.TEXT,
			allowNull: true,
		},
		device_id: {
			type: DataTypes.TEXT,
			allowNull: true,
		},
		textarea_id: {
			type: DataTypes.TEXT,
			allowNull: true,
		},
		toxicity_score: {
			type: DataTypes.JSONB,
			allowNull: true,
		},
		model: {
			type: DataTypes.STRING,
			allowNull: false,
		},
		model_config_full: {
			type: DataTypes.JSONB,
			allowNull: true,
		},
		response_format: {
			type: DataTypes.JSONB,
			allowNull: true,
		},
		run_duration_secs: {
			type: DataTypes.FLOAT,
			allowNull: true,
		},
		response_full: {
			type: DataTypes.JSONB,
			allowNull: true,
		},
		response_finish_reason: {
			type: DataTypes.STRING,
			allowNull: true,
		},
		response_content: {
			type: DataTypes.JSONB,
			allowNull: true,
		},
		response_usage: {
			type: DataTypes.JSONB,
			allowNull: true,
		},
		response_model: {
			type: DataTypes.STRING,
			allowNull: true,
		},
		rephrasing_score: {
			type: DataTypes.FLOAT,
			defaultValue: 0,
			allowNull: true,
		},
		reasoning_score: {
			type: DataTypes.FLOAT,
			defaultValue: 0,
			allowNull: true,
		},
		is_suggestion_accepted: {
			type: DataTypes.BOOLEAN,
			defaultValue: false,
			allowNull: true,
		},
		feedback: {
			type: DataTypes.TEXT,
			allowNull: true,
		},
		metadata: {
			type: DataTypes.JSONB,
			allowNull: true,
		},
		errors: {
			type: DataTypes.JSONB,
			allowNull: true,
		},
	},
	{
		tableName: 'review_logs',
		timestamps: true,
		paranoid: true,
	}
)

module.exports = ReviewLog
