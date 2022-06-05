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
 * @param timestampOut Timestamp where the user is signed out at
 * @param note (optional) Note to add to the signout
 */
export async function signOutUser(id: string, timestampOut: Date | number, note: string): Promise<void> {
	const signout = await getUserSignOutStatus(id, timestampOut);
	if (signout) throw "ERR_USER_SIGNED_OUT";

	const pendingStatus = await findPendingSignOuts(timestampOut);
	if (pendingStatus) throw "ERR_PENDING_SIGN_OUTS_EXIST";

	await SignOut.create({
		userId: id,
		timestampOut,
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
export async function listUserSignOuts(date: Date): Promise<SignOutWithStatusInterface[]> {
	const curDate = dayjs(date);

	const startOfDay = curDate.tz(config.TIMEZONE).startOf("day").toDate();

	const signouts = await SignOut.find({
		timestampOut: {
			$gte: startOfDay,
			$lte: date
		}
	});

	let toReturn: SignOutWithStatusInterface[] = [];

	signouts.forEach(signout => {
		// If a sign in timestamp is filed: check if current date is within two constraints. If it is not, skip
		if (signout.timestampIn && date > signout.timestampIn) return;

		toReturn.push({
			...signout.toObject(),
			status: true
		})
	});

	return toReturn;
}

/**
 * This function will check if any sign outs are present that do not have a timestampIn
 * @param date Current Date
 */
export async function findPendingSignOuts(date: Date | number): Promise<boolean> {
	const curDate = dayjs(date);

	const startOfDay = curDate.tz(config.TIMEZONE).startOf("day").toDate();
	const endOfDay = curDate.tz(config.TIMEZONE).endOf("day").toDate();

	const signouts = await SignOut.find({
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