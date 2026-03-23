import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
    email: {
        type: String,
        required: [true, 'Please provide an email for this user.'],
        unique: true,
    },
    password: {
        type: String,
    },
    name: {
        type: String,
    },
    image: {
        type: String,
    },
    provider: {
        type: String,
        default: 'credentials',
    },
}, { timestamps: true });

export default mongoose.models.User || mongoose.model('User', UserSchema);
