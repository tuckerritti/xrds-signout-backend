import {Request, Response, NextFunction} from "express";
import {
	getAllUsers,
	signOutUser as signOutUser_db,
	signInUser as signInDb,
	listUserSignOuts,
	getAllRequests,
	completeRequestById,
	getSignoutHistory
} from "../database";

/**
 * GET
 * RESTRICTED API 
 *
 * List all users in the database that are not admin with their signout status
 */
export async function listUsers(req: Request, res: Response, next: NextFunction) {
	try {
		// Grab all users from the database
		const usersDocument = await getAllUsers();

		// Convert mongoose hydrated document array to a plain object array
		const users = usersDocument.map(e => e.toObject());

		res.json({users});
	} catch (err) {
		return next(err);
	}
}

/**
 * GET
 * RESTRICTED API
 *
 * List all requests
 */
export async function listRequests(req: Request, res: Response, next: NextFunction) {
	try {
		const requestsDocument = await getAllRequests();

		const requests = requestsDocument.map(e => e.toObject());

		res.json({requests});
	} catch (err) {
		return next(err);
	}
}

/**
 * GET
 * RESTRICTED API 
 *
 * Requires:
 * req.body.day - A date object for the day the history should be retrieved on, or null for current time
 *
 * Get all signouts on a day, both pending and completed
 */
export async function listSignouts(req: Request, res: Response, next: NextFunction) {
	const dayString = req.query.day as string | null;

	const day = dayString ? new Date(dayString) : null;
	if (day !== null) {
		if (
			isNaN(day.getTime()) ||
			(day.getTime() > new Date().getTime())
		) return res.status(400).json({"error": "ERR_DAY_INVALID"});
	}

	try {
		const history = await getSignoutHistory(day);
		const signouts = await listUserSignOuts(day);

		res.status(200).json({history, signouts});
	} catch (err) {
		return next(err);
	}
}

/**
 * POST
 * RESTRICTED API 
 *
 * Requires:
 * req.body.user - User to sign out
 * req.body.note (optional) - Note to add to the signout
 *
 * Sign out a user
 */
export async function signOutUser(req: Request, res: Response, next: NextFunction) {
	try {
		const user = req.body.user;
		const note = (req.body.note) ? req.body.note.toString() : "";

		if (!user) return res.status(400).json({"error": "ERR_USER_MISSING"});
		if (note.length > 255) return res.status(400).json({"error": "ERR_LENGTH_TOO_LONG"});

		await signOutUser_db(user, req.session.userId!, note);

		res.json({"success": true});
	} catch (err) {
		if (err === "ERR_USER_SIGNED_OUT" || err === "ERR_PENDING_SIGN_OUTS_EXIST")
			return res.status(400).json({"error": err});

		return next(err);
	}
}

/**
 * POST
 * RESTRICTED API 
 *
 * Requires:
 * req.body.user
 * req.body.timestampIn
 *
 * Sign in a user
 */
export async function signInUser(req: Request, res: Response, next: NextFunction) {
	try {
		const user = req.body.user;
		const timestampIn = Date.parse(req.body.timestampIn);

		if (!user) return res.status(400).json({"error": "ERR_USER_MISSING"});
		if (isNaN(timestampIn)) return res.status(400).json({"error": "ERR_MALFORMED_TIMESTAMP_IN"});

		await signInDb(user, timestampIn);

		res.json({"success": true});
	} catch (err) {
		if (err === "ERR_USER_NOT_SIGNED_OUT") return res.status(400).json({"error": err});

		return next(err);
	}
}

/**
 * POST
 * RESTRICTED API 
 *
 * Requires:
 * req.body.id - Request id
 *
 * Deny a request
 */
export async function completeRequest(req: Request, res: Response, next: NextFunction) {
	try {
		const id = req.body.id;

		if (!id) return res.status(400).json({"error": "ERR_ID_MISSING"});

		await completeRequestById(id);

		res.json({"success": true});
	} catch (err) {
		return next(err);
	}
}