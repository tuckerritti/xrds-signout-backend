const mongoose = require('mongoose');

const config = require("./config");

const User = require("./models/User");
const SignOuts = require("./models/SignOuts");

// Connect to database
mongoose.connect(config.DB_URL, {
	useNewUrlParser: true,
	useUnifiedTopology: true,
	useFindAndModify: false,
	useCreateIndex: true
})

mongoose.connection.on('error', function (err) {
	console.error(err)
})

/**
 * Create a user if they do not already exist in the database
 *
 * @param {string} id ID from Google's servers
 * @param {function(err,user)} callback Database callback
 */
exports.createUserIfNotExists = function (id, callback) {
	User.findOne({google_id: id}, function (err, user) {
		if (err) return callback(err);

		if (!user) {
			User.create({
				google_id: id
			}, function (err, user) {
				if (err) return callback(err);

				callback(null, user);
			})
		}
	})
}

/**
 * Get a user from the database
 *
 * @param {string} id User UUID
 * @param {function(err,user)} callback Database callback
 */
exports.getUser = function (id, callback) {
	User.findOne({id: id}, function (err, user) {
		if (err) return callback(err);

		callback(null, user);
	})
}

/**
 * Get all users from the database
 *
 * @param {function(err,users)} callback Database callback
 */
exports.getAllUsers = function (callback) {
	User.find({}, function (err, users) {
		if (err) return callback(err);

		callback(null, users);
	})
}

/**
 * Sign out a user
 *
 * @param {string} id UUID of user to sign out
 * @param {date} timestampOut Timestamp where the user is signed out at
 * @param {date} timestampIn Timestamp where the user is required to be signed back in
 * @param {function(err)} callback Database callback
 */
exports.signOutUser = function (id, timestampOut, timestampIn, callback) {
	// TODO: Code this
}

/**
 * Sign back in a user
 *
 * @param {string} id UUID of user to sign in
 * @param {date} timestampIn Timestamp where user is signed back in
 * @param {function(err)} callback Database callback
 */
exports.signInUser = function (id, timestampIn, callback) {
	// TODO: Code this
}