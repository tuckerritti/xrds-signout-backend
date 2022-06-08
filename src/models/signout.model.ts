import {model, Schema, ObjectId} from "mongoose";
import {v4 as uuid} from "uuid";

// If this is updated here, it MUST be updated on the frontend as well
export interface SignOutInterface {
	_id?: ObjectId;
	id: string;
	userId: string;
	timestampOut: Date;
	timestampIn: Date;
	note: string;
}

const schema = new Schema<SignOutInterface>({
	id: {type: String, unique: true},
	userId: String,
	timestampOut: Date,
	timestampIn: Date,
	note: String
});

schema.pre<SignOutInterface>("save", function (next) {
	let self = this;

	self.id = uuid();
	next();
});

const SignOut = model<SignOutInterface>("Signout", schema);

export default SignOut;