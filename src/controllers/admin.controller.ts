import {Request, Response, NextFunction} from "express";
import {
	getAllUsers,
	signOutUser as signOutDb,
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
export function listUsers(req: Request, res: Response, next: NextFunction) {
	// Grab all users from the database
	getAllUsers(function (err, usersDocument) {
		if (err) return next(err);

		// Convert mongoose hydrated document array to a plain object array
		const users: SignOutUserInterface[] = usersDocument!.map(user => user.toObject());

		listUserSignOuts(new Date(), function (err, signouts) {
			if (err) return next(err);

			signouts!.forEach(signout => {
				// Find the user index from the users array
				const userIndex = users!.findIndex(e => e.id === signout.userId);

				// Make sure the user exists, otherwise skip
				if (userIndex === -1) return;

				// Add the signout to the user
				users[userIndex].signout = signout;
			})

			res.json(users);
		})
	})
}

/**
 * POST
 * RESTRICTED API - JWT
 *
 * Requires:
 * req.body.user - User to sign out
 * req.body.timestampOut - Timestamp when the user should be signed out
 *
 * Sign out a user
 */
export function signOutUser(req: Request, res: Response, next: NextFunction) {
	const user = req.body.user;
	const timestampOut = Date.parse(req.body.timestampOut);

	if (!user) return res.status(400).json({"error": "ERR_USER_MISSING"});
	if (isNaN(timestampOut)) return res.status(400).json({"error": "ERR_MALFORMED_TIMESTAMP_OUT"});

	signOutDb(user, timestampOut, function (err) {
		if (err) {
			if (err === "ERR_USER_SIGNED_OUT" || err === "ERR_PENDING_SIGN_OUTS_EXIST")
				return res.status(400).json({"error": err});

			return next(err);
		}

		return res.status(200).json({"success": true});
	})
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
export function signInUser(req: Request, res: Response, next: NextFunction) {
	const user = req.body.user;
	const timestampIn = Date.parse(req.body.timestampIn);

	if (!user) return res.status(400).json({"error": "ERR_USER_MISSING"});
	if (isNaN(timestampIn)) return res.status(400).json({"error": "ERR_MALFORMED_TIMESTAMP_IN"});

	signInDb(user, timestampIn, function (err) {
		if (err) {
			if (err === "ERR_USER_NOT_SIGNED_OUT") return res.status(400).json({"error": err});

			return next(err);
		}

		return res.status(200).json({"success": true});
	})
}