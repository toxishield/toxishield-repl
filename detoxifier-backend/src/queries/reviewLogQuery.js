const { Op } = require('sequelize')
const ReviewLog = require('../models/ReviewLog')

class ReviewLogQuery {
	async create(data) {
		return await ReviewLog.create(data)
	}

	async findAll() {
		return await ReviewLog.findAll()
	}

	async findById(id) {
		return await ReviewLog.findByPk(id)
	}

	async findOneLatest(device_id) {
		return await ReviewLog.findOne({
			where: {
				device_id: {
					[Op.ne]: device_id,
				},
			},
			order: [['createdAt', 'DESC']],
		})
	}

	async findByDeviceAndTextarea(device_id, textarea_id) {
		return await ReviewLog.findOne({
			where: {
				device_id: device_id,
				textarea_id: textarea_id,
			},
			order: [['createdAt', 'DESC']],
		})
	}

	async findByDevice(device_id) {
		return await ReviewLog.findOne({
			where: {
				device_id: device_id,
			},
			order: [['createdAt', 'DESC']],
		})
	}

	async update(id, data) {
		const reviewLog = await this.findById(id)
		if (reviewLog) {
			return await reviewLog.update(data)
		}
		return null
	}

	async delete(id) {
		const reviewLog = await this.findById(id)
		if (reviewLog) {
			await reviewLog.destroy()
			return true
		}
		return false
	}
}

module.exports = new ReviewLogQuery()
