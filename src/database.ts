import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import mongoose, {HydratedDocument} from "mongoose";
import session from "express-session";
import {default as connectMongoDBSession} from "connect-mongodb-session";
import config from "./config";
import User, {UserInterface} from "./models/user.model";
import SignOut, {SignOutInterface} from "./models/signout.model";
import Request, {RequestInterface} from "./models/request.model";

dayjs.extend(utc);
dayjs.extend(timezone);

// Connect session module to database
const MongoDBStore = connectMongoDBSession(session);
const sessionStore = new MongoDBStore({
	uri: config.DB_URL!,
	collection: "sessions"
});

sessionStore.on("error", function (err) {
	console.error(err);
});

export {sessionStore};

// Connect to database
mongoose.connect(config.DB_URL!, {
	keepAlive: true
}).catch(err => {
	console.error(err);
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
		}).catch(err => {
			console.error(err);
		});
	}, 3000);
})

/**
 * Create a user if they do not already exist in the database
 *
 * @param googleId ID from Google's servers
 * @param name User's full name
 */
export async function createUserIfNotExists(googleId: string, name: string): Promise<HydratedDocument<UserInterface>> {
	const user = await User.findOne({googleId});
	if (user) return user;

	return User.create({googleId, name});
}

/**
 * Get a user from the database
 *
 * @param id User UUID
 */
export async function getUser(id: string): Promise<HydratedDocument<UserInterface> | null> {
	return User.findOne({id: id});
}

/**
 * Get all users from the database
 */
export async function getAllUsers(): Promise<HydratedDocument<UserInterface>[]> {
	return User.find({admin: false});
}

/**
 * Sign out a user
 *
 * @param id UUID of user to sign out
 * @param adminId ID of admin signing user out
 * @param note (optional) Note to add to the signout
 */
export async function signOutUser(id: string, adminId: string, note: string): Promise<void> {
	const now = new Date();

	const signout = await getUserSignOutStatus(id, now);
	if (signout) throw "ERR_USER_SIGNED_OUT";

	const pendingStatus = await findPendingSignOuts(id, now);
	if (pendingStatus) throw "ERR_PENDING_SIGN_OUTS_EXIST";

	// Complete all pending requests for the user
	await completeRequestByUser(id);

	await SignOut.create({
		userId: id,
		adminId,
		timestampOut: now,
		note
	})

	return;
}

/**
 * Sign back in a user
 *
 * @param id UUID of user to sign in
 * @param timestampIn Timestamp where user is signed back in
 */
export async function signInUser(id: string, timestampIn: Date | number) {
	const signout = await getUserSignOutStatus(id, timestampIn);
	if (!signout) throw "ERR_USER_NOT_SIGNED_OUT";

	await SignOut.findOneAndUpdate({id: signout?.id}, {timestampIn: timestampIn});

	return;
}

/**
 * Get a user's sign out status. This function will take a date and tell if the user has been signed out
 * @param id User ID
 * @param date Date to find sign out in
 */
export async function getUserSignOutStatus(id: string, date: Date | number): Promise<HydratedDocument<SignOutInterface> | null> {
	const curDate = dayjs(date);

	/* This is needed because otherwise, signouts from previous days would also be counted. The line below takes the
	 current date (curDate) in UTC, converts it to local time defined in config.TIMEZONE, and then sets itself to be
	 the beginning of the **local** day */
	const startOfDay = curDate.tz(config.TIMEZONE).startOf("day").toDate();

	// Example timeline: startOfDay______timestampOut___->___date
	const signout = await SignOut.findOne({
		userId: id,
		timestampOut: {$gte: startOfDay, $lte: date}
	}).sort({timestampOut: -1}) // Sort by timestampOut DESC

	// If there is a signout present, then check if it has a timestampIn.
	// If it does, make sure {date} is before the timestampIn.
	// If it doesn't, then the user is signed out for the rest of the day
	if (signout && ((signout.timestampIn && date < signout.timestampIn) || !signout.timestampIn)) return signout;

	// If no sign out is present, student is not signed out
	return null;
}

export interface SignOutWithStatusInterface extends SignOutInterface {
	status: boolean // If user is signed out or not
}

/**
 * List all sign outs that are currently active on {date}
 * @param date Date to find sign outs in
 */
export async function listUserSignOuts(date: Date | null): Promise<SignOutWithStatusInterface[]> {
	const curDate = date ? dayjs(date) : dayjs();

	const startOfDay = curDate.tz(config.TIMEZONE).startOf("day").toDate();

	const signouts = await SignOut.find({
		timestampOut: {
			$gte: startOfDay,
			$lte: curDate.toDate()
		}
	});

	let toReturn: SignOutWithStatusInterface[] = [];

	signouts.forEach(signout => {
		// If a sign in timestamp is filed: check if current date is within two constraints. If it is not, skip
		if (signout.timestampIn && curDate.toDate() > signout.timestampIn) return;

		toReturn.push({
			// The triple dot notation takes all objects inside the object that is returned from toObject(), and puts
			// them in the top level object. For example, instead of the pushed object looking like {signout: {SOME: RANDOM, DATA: HERE}, status: true},
			// it looks like {SOME: RANDOM, DATA: HERE, status: true}
			...signout.toObject(),
			status: true
		})
	});

	return toReturn;
}

/**
 * This function will check if any sign outs are present that do not have a timestampIn with a user's id
 * @param user User's ID
 * @param date Current Date
 */
export async function findPendingSignOuts(user: string, date: Date | number): Promise<boolean> {
	const curDate = dayjs(date);

	const startOfDay = curDate.tz(config.TIMEZONE).startOf("day").toDate();
	const endOfDay = curDate.tz(config.TIMEZONE).endOf("day").toDate();

	const signouts = await SignOut.find({
		userId: user,
		timestampOut: {
			$gte: startOfDay,
			$lte: endOfDay
		}
	})

	let pendingSignout = false;
	signouts.forEach(signout => {
		if (!pendingSignout) pendingSignout = !signout.timestampIn;
	})

	return pendingSignout;
}

/**
 * Request a sign out for a user
 * @param user User ID
 * @param note Note to attach to request
 * @returns New status of the request
 */
export async function changeSignOutRequest(user: string, note: string): Promise<boolean> {
	const id = await getUserRequestStatus(user);

	if (!id) {
		await Request.create({userId: user, timestamp: new Date(), note});
		return true;
	} else {
		await Request.findOneAndUpdate({id}, {completed: true});
		return false;
	}
}

/**
 * Return a boolean indicating if a user has requested a sign-out
 * @param user User ID
 * @returns ID of request if request is present, or null if it isn't
 */
export async function getUserRequestStatus(user: string): Promise<string | null> {
	const curDate = dayjs();

	const startOfDay = curDate.tz(config.TIMEZONE).startOf("day").toDate();
	const now = new Date();

	const request = await Request.findOne({userId: user, completed: false, timestamp: {$gte: startOfDay, $lte: now}});

	return (request) ? request.id : null;
}

/**
 * Get all requests from the database for the day
 */
export async function getAllRequests(): Promise<HydratedDocument<RequestInterface>[]> {
	const curDate = dayjs();

	const startOfDay = curDate.tz(config.TIMEZONE).startOf("day").toDate();
	const now = new Date();

	return Request.find({
		timestamp: {
			$gte: startOfDay,
			$lte: now
		},
		completed: false
	});
}

/**
 * Complete a request by request id
 * @param id Request ID
 */
export async function completeRequestById(id: string): Promise<void> {
	await Request.findOneAndUpdate({id}, {completed: true});
}

/**
 * Complete a request by user id
 * @param user User ID
 */
async function completeRequestByUser(user: string): Promise<void> {
	const curDate = dayjs();

	const startOfDay = curDate.tz(config.TIMEZONE).startOf("day").toDate();
	const now = new Date();

	await Request.findOneAndUpdate({
		userId: user,
		timestamp: {
			$gte: startOfDay,
			$lte: now
		},
		completed: false
	}, {
		completed: true
	});
}

/**
 * Get all signouts that have been signed in on a current day
 * @param day Date object on the day that the history should be fetched on
 */
export async function getSignoutHistory(day: Date | null): Promise<{userId: string, timestampOut: Date, timestampIn: Date}[]> {
	// If day is passed, create a dayjs object for that date, otherwise create one for now
	const date = day ? dayjs(day) : dayjs();

	const startOfDay = date.tz(config.TIMEZONE).startOf("day").toDate();
	const endOfDay = date.tz(config.TIMEZONE).endOf("day").toDate();

	const requests = await SignOut.find({
		timestampOut: {
			$gte: startOfDay,
			$lte: endOfDay
		},
		timestampIn: {$exists: true}
	});

	return requests.map(request => {
		return {
			userId: request.userId,
			timestampOut: request.timestampOut,
			timestampIn: request.timestampIn!
		}
	})
}