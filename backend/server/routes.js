const admin = require("./admin");
const auth = require("./auth");
const user = require("./user");

module.exports = function (app) {
	app.get("/auth/login/google", auth.redirectGoogleOAuth);
	app.post("/auth/login/google/callback", auth.googleCallback);

	app.get("/admin/user/list", admin.listUsers);
	app.post("/admin/user/signout", admin.signOutUser);
	app.post("/admin/user/signin", admin.signInUser);

	app.get("/user/status", user.getUserStatus);

	app.get("*", (req, res) => {
		res.status(404).send("404");
	})
}