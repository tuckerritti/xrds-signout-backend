import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import mongoose, {HydratedDocument} from "mongoose";
import config from "./config";
import User, {UserInterface} from "./models/user.model";
import SignOut, {SignOutInterface} from "./models/signout.model";

dayjs.extend(utc);
dayjs.extend(timezone);

// Connect to database
mongoose.connect(config.DB_URL!, {
	keepAlive: true
});

// Mongoose error handler
mongoose.connection.on("error", function (err) {
	console.error(err)
});

// Attempt to reconnect the database if disconnected
mongoose.connection.on("disconnected", () => {
	console.log("Mongoose connection has disconnected. Attempting to reconnect.");
	setTimeout(() => {
		mongoose.connect(config.DB_URL!, {
			keepAlive: true,
			socketTimeoutMS: 3000,
			connectTimeoutMS: 3000
		});
	}, 3000);
})

/**
 * Create a user if they do not already exist in the database
 *
 * @param googleId ID from Google's servers
 * @param name User's full name
 * @param callback Database callback
 */
export function createUserIfNotExists(googleId: string, name: string, callback: (err: any, user?: UserInterface) => void) {
	User.findOne({googleId}).exec(function (err, user) {
		if (err) return callback(err);
		if (user) return callback(null, user);

		User.create({googleId, name}, function (err, user) {
			if (err) return callback(err);

			callback(null, user);
		})
	})
}

/**
 * Get a user from the database
 *
 * @param id User UUID
 * @param callback Database callback
 */
export function getUser(id: string, callback: (err: any, user?: HydratedDocument<UserInterface> | null) => void) {
	User.findOne({id: id}).exec(function (err, user) {
		if (err) return callback(err);

		callback(null, user);
	})
}

/**
 * Get all users from the database
 *
 * @param {function(err:Object,users:Array)} callback Database callback
 */
export function getAllUsers(callback: (err: any, user?: HydratedDocument<UserInterface>[]) => void) {
	User.find({admin: false}).exec(function (err, users) {
		if (err) return callback(err);

		callback(null, users);
	})
}

/**
 * Sign out a user
 *
 * @param id UUID of user to sign out
 * @param timestampOut Timestamp where the user is signed out at
 * @param callback Database callback
 */
export function signOutUser(id: string, timestampOut: Date | number, callback: (err: any) => void) {
	getUserSignOutStatus(id, timestampOut, function (err, status) {
		if (err) return callback(err);
		if (status) return callback("ERR_USER_SIGNED_OUT");

		findPendingSignOuts(timestampOut, function (err, pendingStatus) {
			if (err) return callback(err);
			if (pendingStatus) return callback("ERR_PENDING_SIGN_OUTS_EXIST");

			SignOut.create({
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
 * @param id UUID of user to sign in
 * @param timestampIn Timestamp where user is signed back in
 * @param callback Database callback
 */
export function signInUser(id: string, timestampIn: Date | number, callback: (err: any) => void) {
	getUserSignOutStatus(id, timestampIn, function (err, status, object) {
		if (err) return callback(err);
		if (!status) return callback("ERR_USER_NOT_SIGNED_OUT");

		SignOut.findOneAndUpdate({id: object!.id}, {timestampIn: timestampIn}).exec(function (err) {
			if (err) return callback(err);

			callback(null);
		})
	})
}

/**
 * Get a user's sign out status. This function will take a date and tell if the user has been signed out
 * @param id User ID
 * @param date Date to find sign out in
 * @param callback Database callback that returns a signout {status} on a given {date}
 */
export function getUserSignOutStatus(id: string, date: Date | number, callback: (err: any, status?: Boolean, object?: HydratedDocument<SignOutInterface>) => void) {
	const curDate = dayjs(date);

	/* This is needed because otherwise, signouts from previous days would also be counted. The line below takes the
	 current date (curDate) in UTC, converts it to local time defined in config.TIMEZONE, and then sets itself to be
	 the beginning of the **local** day */
	const startOfDay = curDate.tz(config.TIMEZONE).startOf("day").toDate();

	// Example timeline: startOfDay______timestampOut___->___date
	SignOut.findOne({userId: id, timestampOut: {$gte: startOfDay, $lte: date}})
		.sort({timestampOut: -1}) // Sort by timestampOut DESC
		.exec(function (err, signout) {
			if (err) return callback(err);

			if (signout) {
				// If a sign in timestamp is filed, then return if the time is valid
				if (signout.timestampIn) return callback(null, date < signout.timestampIn, signout);

				// If no timestamp is present, student is signed out
				return callback(null, true, signout);
			} else {
				// If no sign out is present, student is not signed out
				return callback(null, false);
			}
		})
}

export interface SignOutWithStatusInterface extends SignOutInterface {
	status: boolean // If user is signed out or not
}

/**
 * List all sign outs that are currently active on {date}
 * @param date Date to find sign outs in
 * @param callback Callback that returns all sign outs {status} on a given {date}
 */
export function listUserSignOuts(date: Date, callback: (err: any, signouts?: SignOutWithStatusInterface[]) => void) {
	const curDate = dayjs(date);

	const startOfDay = curDate.tz(config.TIMEZONE).startOf("day").toDate();

	SignOut.find({
		timestampOut: {
			$gte: startOfDay,
			$lte: date
		}
	}).exec(function (err, signouts) {
		if (err) return callback(err);

		let toReturn: SignOutWithStatusInterface[] = [];

		signouts.forEach(signout => {
			// If a sign in timestamp is filed: check if current date is within two constraints. If it is not, skip
			if (signout.timestampIn && date > signout.timestampIn) return;

			toReturn.push({
				...signout.toObject(),
				status: true
			})
		});

		return callback(null, toReturn);
	})
}

/**
 * This function will if any sign outs are present that do not have a timestampIn
 * @param date Current Date
 * @param callback Database callback
 */
export function findPendingSignOuts(date: Date | number, callback: (err: any, pendingSignout?: boolean) => void) {
	const curDate = dayjs(date);

	const startOfDay = curDate.tz(config.TIMEZONE).startOf("day").toDate();
	const endOfDay = curDate.tz(config.TIMEZONE).endOf("day").toDate();

	SignOut.find({
		timestampOut: {
			$gte: startOfDay,
			$lte: endOfDay
		}
	}).exec(function (err, signouts) {
		if (err) return callback(err);

		let pendingSignout = false;

		signouts.forEach(signout => {
			if (!pendingSignout) pendingSignout = !signout.timestampIn;
		})

		return callback(null, pendingSignout);
	})
}