const database = require("./database");

/**
 * GET
 * RESTRICTED API - JWT
 *
 * Get a client's sign out status. Requires the user to be signed in with a req.user parameter from the JWT middleware
 * in index.js
 */
exports.getUserStatus = function (req, res, next) {
	if (!req.user.uuid) return res.status(401).json({"error": "ERR_UNAUTHORIZED"});

	database.getUser(req.user.uuid, function (err, user) {
		if (err) return next(err);
		if (!user) return next("ERR_USER_NOT_FOUND");

		database.getUserSignOutStatus(user.id, new Date(), function (err, status, object) {
			if (err) return next(err);

			let json = {status};
			if (object && status) json.timestampOut = object.timestampOut;

			res.json(json);
		})
	})
}