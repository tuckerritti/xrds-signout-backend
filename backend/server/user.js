const database = require("./database");

exports.getUserStatus = function (req, res, next) {
	if (req.user.uuid) return res.status(401).json({"error": "ERR_UNAUTHORIZED"});

	database.getUser(req.user.uuid, function (err, user) {
		if (err) return next(err);
	})
}