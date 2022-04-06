const database = require("./database");

/**
 * GET
 * RESTRICTED API - JWT
 *
 * List all users in the database
 */
exports.listUsers = function (req, res, next) {
	if (!req.user.uuid) return res.status(401).json({"error": "ERR_UNAUTHORIZED"});

	// Ensure user is admin
	database.getUser(req.user.uuid, function (err, user) {
		if (err) return next(err);

		if (!user) return res.status(404).json({"error": "ERR_USER_NOT_FOUND"});
		if (!user.admin) return res.status(401).json({"error": "ERR_UNAUTHORIZED"});

		// Grab all users from the database
		database.getAllUsers(function (err, users) {
			if (err) return next(err);

			// Create a blank signout on each user
			users.forEach(result => {
				result.signout = null;
			});

			// Grab all sign outs today from the database
			database.listUserSignOuts(new Date(), function (err, statuses) {
				if (err) return next(err);

				// A try catch is used here because if the inner function was to `return next()` the error, it would
				// only break the forEach loop, however the program would still attempt to return `res.json(users)`
				try {
					// Add each sign out to user
					statuses.forEach(result => {
						const index = users.findIndex(e => e.id === result.userId);
						if (index === -1) throw new Error("ERR_USER_NOT_FOUND");

						delete result.userId;

						users[index].signout = result;
					});
				} catch (err) {
					return next(err);
				}

				res.json(users);
			})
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
exports.signOutUser = function (req, res, next) {
	if (!req.user.uuid) return res.status(401).json({"error": "ERR_UNAUTHORIZED"});

	// Ensure user is admin
	database.getUser(req.user.uuid, function (err, user) {
		if (err) return next(err);

		if (!user) return res.status(404).json({"error": "ERR_USER_NOT_FOUND"});
		if (!user.admin) return res.status(401).json({"error": "ERR_UNAUTHORIZED"});

		const userToSignOut = req.body.user;
		const timestampOut = Date.parse(req.body.timestampOut);

		if (isNaN(timestampOut)) return res.status(400).json({"error": "ERR_MALFORMED_TIMESTAMP_OUT"});

		database.signOutUser(userToSignOut, timestampOut, function (err) {
			if (err) {
				if (err === "ERR_USER_SIGNED_OUT" || err === "ERR_PENDING_SIGN_OUTS_EXIST")
					return res.status(400).json({"error": err});

				return next(err);
			}

			return res.status(200).send("success");
		})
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
exports.signInUser = function (req, res, next) {
	if (!req.user.uuid) return res.status(401).json({"error": "ERR_UNAUTHORIZED"});

	// Ensure user is admin
	database.getUser(req.user.uuid, function (err, user) {
		if (err) return next(err);

		if (!user) return res.status(404).json({"error": "ERR_USER_NOT_FOUND"});
		if (!user.admin) return res.status(401).json({"error": "ERR_UNAUTHORIZED"});

		const userToSignOut = req.body.user;
		const timestampIn = req.body.timestampIn;

		database.signInUser(userToSignOut, timestampIn, function (err) {
			if (err) {
				if (err === "ERR_USER_NOT_SIGNED_OUT") return res.status(400).json({"error": err});
				return next(err);
			}

			return res.status(200).send("success");
		})
	})
}