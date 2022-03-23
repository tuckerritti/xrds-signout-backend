const mongoose = require("mongoose");
const {v4: uuid} = require("uuid");

const Schema = mongoose.Schema;

const signOutSchema = new Schema({
	id: String,
	userId: String,
	timestampOut: Date,
	timestampIn: Date
})

signOutSchema.pre("save", function (next) {
	let self = this;

	self.id = uuid();
	next();
})

module.exports = mongoose.model("Signouts", signOutSchema);