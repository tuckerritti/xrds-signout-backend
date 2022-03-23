const jwt = require("jsonwebtoken");

const config = require("./config");
const database = require("./database");

/**
 * GET
 * RESTRICTED API - JWT
 *
 * List all users in the database
 */
exports.listUsers = function (req, res, next) {
	if (req.user.uuid) return res.status(401).json({"error": "ERR_UNAUTHORIZED"});

	database.getUser(req.user.uuid, function (err, user) {
		if (err) return next(err);

		if (!user) return res.status(404).json({"error": "ERR_USER_NOT_FOUND"});
		if (!user.admin) return res.status(401).json({"error": "ERR_UNAUTHORIZED"});

		database.getAllUsers(function (err, users) {
			if (err) return next(err);

			res.json(users);
		})
	})
}

/**
 * POST
 * RESTRICTED API - JWT
 *
 * Requires:
 * req.body.jwt
 * req.body.user
 * req.body.timestampOut
 * req.body.timestampIn
 *
 * Sign out a user
 */
exports.signOutUser = function (req, res, next) {
	if (req.user.uuid) return res.status(401).json({"error": "ERR_UNAUTHORIZED"});

	database.getUser(req.user.uuid, function (err, user) {
		if (err) return next(err);

		if (!user) return res.status(404).json({"error": "ERR_USER_NOT_FOUND"});
		if (!user.admin) return res.status(401).json({"error": "ERR_UNAUTHORIZED"});

		const userToSignOut = req.body.user;
		const timestampOut = req.body.timestampOut;
		const timestampIn = req.body.timestampIn;

		database.signOutUser(userToSignOut, timestampOut, timestampIn, function (err) {
			if (err) return next(err);

			return res.status(200);
		})
	})
}

/**
 * POST
 * RESTRICTED API - JWT
 *
 * Requires:
 * req.body.jwt
 * req.body.user
 * req.body.timestampIn
 *
 * Sign in a user
 */
exports.signInUser = function (req, res, next) {
	if (req.user.uuid) return res.status(401).json({"error": "ERR_UNAUTHORIZED"});

	database.getUser(req.user.uuid, function (err, user) {
		if (err) return next(err);

		if (!user) return res.status(404).json({"error": "ERR_USER_NOT_FOUND"});
		if (!user.admin) return res.status(401).json({"error": "ERR_UNAUTHORIZED"});

		const userToSignOut = req.body.user;
		const timestampIn = req.body.timestampIn;

		database.signInUser(userToSignOut, timestampIn, function (err) {
			if (err) return next(err);

			return res.status(200);
		})
	})
}