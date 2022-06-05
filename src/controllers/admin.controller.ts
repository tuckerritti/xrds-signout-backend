import {Request, Response, NextFunction} from "express";
import {
	getAllUsers,
	signOutUser as signOutUser_db,
	signInUser as signInDb,
	listUserSignOuts
} from "../database";
import {UserInterface} from "../models/user.model";

interface SignOutUserInterface extends UserInterface {
	signout?: Object
}

/**
 * GET
 * RESTRICTED API - JWT
 *
 * List all users in the database that are not admin
 */
export async function listUsers(req: Request, res: Response, next: NextFunction) {
	try {
		// Grab all users from the database
		const usersDocument = await getAllUsers();

		// Convert mongoose hydrated document array to a plain object array
		const users: SignOutUserInterface[] = usersDocument.map(user => user.toObject());

		const signouts = await listUserSignOuts(new Date());

		signouts!.forEach(signout => {
			// Find the user index from the users array
			const userIndex = users!.findIndex(e => e.id === signout.userId);

			// Make sure the user exists, otherwise skip
			if (userIndex === -1) return;

			// Add the signout to the user
			users[userIndex].signout = signout;
		})

		res.json(users);
	} catch (err) {
		return next(err);
	}
}

/**
 * POST
 * RESTRICTED API - JWT
 *
 * Requires:
 * req.body.user - User to sign out
 * req.body.timestampOut - Timestamp when the user should be signed out
 * req.body.note (optional) - Note to add to the signout
 *
 * Sign out a user
 */
export async function signOutUser(req: Request, res: Response, next: NextFunction) {
	try {
		const user = req.body.user;
		const timestampOut = Date.parse(req.body.timestampOut);
		const note = (req.body.note) ? req.body.note.toString() : "";

		if (!user) return res.status(400).json({"error": "ERR_USER_MISSING"});
		if (isNaN(timestampOut)) return res.status(400).json({"error": "ERR_MALFORMED_TIMESTAMP_OUT"});
		if (note.length > 255) return res.status(400).json({"error": "ERR_LENGTH_TOO_LONG"});

		await signOutUser_db(user, timestampOut, note);

		res.json({"success": true});
	} catch (err) {
		if (err === "ERR_USER_SIGNED_OUT" || err === "ERR_PENDING_SIGN_OUTS_EXIST")
			return res.status(400).json({"error": err});

		return next(err);
	}
}

/**
 * POST
 * RESTRICTED API - JWT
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