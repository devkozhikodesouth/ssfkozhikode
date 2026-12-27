import mongoose, { Schema, Document, Model, Types } from "mongoose";
import Counter from "./Counter";
import { CAMP } from "@/app/utils/chuvadu";

export interface IChuvaduRegistration extends Document {
  code: string;
  name: string;
  phone: string;
  divisionId: Types.ObjectId;
  designation: string;
  createdAt: Date;
}

const RegistrationSchema: Schema<IChuvaduRegistration> = new Schema(
  {
    code: { type: String, unique: true, sparse: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true, match: /^[6-9]\d{9}$/ },
    divisionId: { type: Schema.Types.ObjectId, ref: "Division", required: true, index: true },
    // Plain text on purpose: the list of designations can change later
    designation: { type: String, required: true, trim: true, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

/* CVK-0001, CVK-0002 … from an atomic counter */
RegistrationSchema.pre("save", async function () {
  if (this.code) return;
  const counter = await Counter.findOneAndUpdate({ name: "chuvaduCode" }, { $inc: { value: 1 } }, { new: true, upsert: true });
  this.code = `${CAMP.codePrefix}-${String(counter.value).padStart(4, "0")}`;
});

const ChuvaduRegistration: Model<IChuvaduRegistration> =
  mongoose.models.ChuvaduRegistration || mongoose.model<IChuvaduRegistration>("ChuvaduRegistration", RegistrationSchema);

export default ChuvaduRegistration;
