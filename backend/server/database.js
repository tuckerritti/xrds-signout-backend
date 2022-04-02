const dayjs = require("dayjs");
dayjs.extend(require("dayjs/plugin/utc"));
dayjs.extend(require("dayjs/plugin/timezone"));
const mongoose = require("mongoose");

const config = require("./config");

const User = require("./models/User");
const SignOuts = require("./models/SignOuts");

// Connect to database
mongoose.connect(config.DB_URL, {
	useNewUrlParser: true,
	useUnifiedTopology: true
})

// Mongoose error handler
mongoose.connection.on("error", function (err) {
	console.error(err)
})

/**
 * Create a user if they do not already exist in the database
 *
 * @param {string} googleId ID from Google's servers
 * @param {function(err:Object,user:Object)} callback Database callback
 */
exports.createUserIfNotExists = function (googleId, callback) {
	User.findOne({googleId})
		.select("id google_id admin")
		.lean()
		.exec(function (err, user) {
			if (err) return callback(err);

			if (!user) {
				User.create({googleId}, function (err, user) {
					if (err) return callback(err);

					delete user._id;

					callback(null, user);
				})
			}
		})
}

/**
 * Get a user from the database
 *
 * @param {string} id User UUID
 * @param {function(err:Object,user:Object)} callback Database callback
 */
exports.getUser = function (id, callback) {
	User.findOne({id: id})
		.select("id google_id admin")
		.lean()
		.exec(function (err, user) {
			if (err) return callback(err);

			// Remove _id from returned value
			delete user._id;

			callback(null, user);
		})
}

/**
 * Get all users from the database
 *
 * @param {function(err:Object,users:Array)} callback Database callback
 */
exports.getAllUsers = function (callback) {
	User.find({})
		.select("id google_id admin")
		.lean()
		.exec(function (err, users) {
			if (err) return callback(err);

			// Remove _id from returned values
			users.forEach(user => {
				delete user._id;
			})

			callback(null, users);
		})
}

/**
 * Sign out a user
 *
 * @param {string} id UUID of user to sign out
 * @param {date} timestampOut Timestamp where the user is signed out at
 * @param {function(err:String|Object)} callback Database callback
 */
exports.signOutUser = function (id, timestampOut, callback) {
	module.exports.getUserSignOutStatus(id, timestampOut, function (err, status) {
		if (err) return callback(err);
		if (status === true) return callback("ERR_USER_SIGNED_OUT");

		module.exports.findPendingSignOuts(timestampOut, function (err, pendingStatus) {
			if (err) return callback(err);
			if (pendingStatus) return callback("ERR_PENDING_SIGN_OUTS_EXIST");

			SignOuts.create({
				userId: id,
				timestampOut: timestampOut
			}, function (err) {
				if (err) return callback(err);

				callback(null);
			})
		})
	})
}

/**
 * Sign back in a user
 *
 * @param {string} id UUID of user to sign in
 * @param {date} timestampIn Timestamp where user is signed back in
 * @param {function(err:String|Object)} callback Database callback
 */
exports.signInUser = function (id, timestampIn, callback) {
	module.exports.getUserSignOutStatus(id, timestampIn, function (err, status, object) {
		if (err) return callback(err);
		if (!status) return callback("ERR_USER_NOT_SIGNED_OUT");

		SignOuts.findOneAndUpdate({id: object.id}, {timestampIn: timestampIn}, function (err) {
			if (err) return callback(err);

			callback(null);
		})
	})
}

/**
 * Get a user's sign out status. This function will take a date and tell if the user has been signed out
 * @param {uuid} id User ID
 * @param {Date} date Date to find sign out in
 * @param {function(err:Object,status:Boolean,object:Object)} callback Database callback that returns a
 * signout {status} on a given {date}
 */
exports.getUserSignOutStatus = function (id, date, callback) {
	const curDate = dayjs(date);

	/* This is needed because otherwise, signouts from previous days would also be counted. The line below takes the
	 current date (curDate) in UTC, converts it to local time defined in config.TIMEZONE, and then sets itself to be
	 the beginning of the **local** day */
	const startOfDay = curDate.tz(config.TIMEZONE).startOf("day").toDate();

	// Example timeline: startOfDay______timestampOut___->___date
	SignOuts.findOne({userId: id, timestampOut: {$gte: startOfDay, $lte: date}})
		.sort({timestampOut: -1}) // Sort by timestampOut DESC
		.select("id timestampOut timestampIn")
		.lean()
		.exec(function (err, signout) {
			if (err) return callback(err);

			if (signout) {
				// Remove _id from returned values
				delete signout._id;

				// If a sign in timestamp is filed, then return if the time is valid
				if (signout.timestampIn) return callback(null, date < signout.timestampIn, signout);

				// If no timestamp is present, student is signed out
				return callback(null, true, signout);
			} else {
				// If no sign out is present, student is not signed out
				return callback(null, false, null);
			}
		})
}

/**
 * List all sign outs on a given day. This function will find all sign outs between {date} and the end of the day.
 * Refer to getUserSignOutStatus in this file for an explanation of the more complicated parts of this function
 * @param {Date} date Date to find sign outs in
 * @param {function(err:Object,object:Object)} callback Callback that returns all signouts {status} on a given {date}
 */
exports.listUserSignOuts = function (date, callback) {
	const curDate = dayjs(date);

	const startOfDay = curDate.tz(config.TIMEZONE).startOf("day").toDate();

	// Using the lean option returns a Plain JavaScript array, instead of a mongoose hydrated array
	SignOuts.find({timestampOut: {$gte: startOfDay, $lte: date}})
		.select("id userId timestampOut timestampIn")
		.lean()
		.exec(function (err, signouts) {
			if (err) return callback(err);

			signouts.forEach(signout => {
				// Remove _id from returned values
				delete signout._id;

				// If a sign in timestamp is filed, then return if the time is valid
				if (signout.timestampIn) {
					signout.status = date < signout.timestampIn;
				} else {
					// If no timestamp is present, student is signed out
					signout.status = true;
				}
			});

			return callback(null, signouts);
		})
}

/**
 * This function will if any sign outs are present that do not have a timestampIn
 * @param {Date} date Current Date
 * @param {function(err:Object,status:Boolean)} callback Database callback
 */
exports.findPendingSignOuts = function (date, callback) {
	const curDate = dayjs(date);

	const startOfDay = curDate.tz(config.TIMEZONE).startOf("day").toDate();
	const endOfDay = curDate.tz(config.TIMEZONE).endOf("day").toDate();

	SignOuts.find({timestampOut: {$gte: startOfDay, $lte: endOfDay}})
		.select("id timestampIn")
		.lean()
		.exec(function (err, signouts) {
			if (err) return callback(err);

			let pendingSignout = false;

			signouts.forEach(signout => {
				if (pendingSignout === false) pendingSignout = !signout.timestampIn;
			})

			return callback(null, pendingSignout);
		})
}