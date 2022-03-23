const mongoose = require("mongoose");
const {v4: uuid} = require("uuid");

const Schema = mongoose.Schema;

const userSchema = new Schema({
	id: String,
	google_id: String,
	admin: {type: Boolean, default: false}
});

userSchema.pre("save", function (next) {
	let self = this;

	self.id = uuid();
	next();
});

module.exports = mongoose.model("User", userSchema);