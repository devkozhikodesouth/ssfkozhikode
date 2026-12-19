import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface ICouncillor extends Document {
  name: string;
  phone: string;
  divisionId: Types.ObjectId | null;
  attended: boolean;
  attendedAt: Date | null;
}

const CouncillorSchema: Schema<ICouncillor> = new Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true, match: /^[6-9]\d{9}$/ },
    // null = no division ("Other")
    divisionId: { type: Schema.Types.ObjectId, ref: "Division", default: null, index: true },
    attended: { type: Boolean, default: false, index: true },
    attendedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const Councillor: Model<ICouncillor> =
  mongoose.models.Councillor || mongoose.model<ICouncillor>("Councillor", CouncillorSchema);

export default Councillor;
