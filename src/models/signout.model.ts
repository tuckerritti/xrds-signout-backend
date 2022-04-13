import {model, Schema, ObjectId} from "mongoose";
import {v4 as uuid} from "uuid";

export interface SignOutInterface {
	_id?: ObjectId;
	id: string;
	userId: string;
	timestampOut: Date;
	timestampIn: Date;
}

const schema = new Schema<SignOutInterface>({
	id: String,
	userId: String,
	timestampOut: Date,
	timestampIn: Date
});

schema.pre<SignOutInterface>("save", function (next) {
	let self = this;

	self.id = uuid();
	next();
});

const SignOut = model<SignOutInterface>("Signout", schema);

export default SignOut;