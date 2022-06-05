import {model, Schema, ObjectId} from "mongoose";
import {AccessTokenPayload} from "../utils/jwt.util";
import {v4 as uuid} from "uuid";

// If this is updated here, it MUST be updated on the frontend as well
export interface UserInterface {
	_id: ObjectId;
	id: string;
	googleId: string;
	admin: boolean;
	name: string;
	generateJWTPayload(fingerprint: string): AccessTokenPayload;
}

const schema = new Schema<UserInterface>({
	id: {type: String, unique: true},
	googleId: {type: String, required: true, unique: true},
	admin: {type: Boolean, default: false},
	name: {type: String, required: true}
});

/**
 * Return a JWT payload for the user
 * @param fingerprint Hashed fingerprint from the generateFingerprint function in jwt.util.ts
 * @returns {Object} JWT Payload
 */
schema.methods.generateJWTPayload = function (fingerprint: string): AccessTokenPayload  {
	return {
		id: this.id,
		googleId: this.googleId,
		admin: this.admin,
		name: this.name,
		fingerprint
	}
};

schema.pre<UserInterface>("save", function (next) {
	this.id = uuid();

	next();
});

const User = model<UserInterface>("User", schema);

export default User;