// repositories/user.repository.ts
import UserModel from '../models/user.model';

export const UserRepository = {
    findByEmail(email: string) {
        return UserModel.findOne({ email }).lean();
    },
    createUser(data: { email: string; passwordHash: string; name?: string }) {
        return UserModel.create(data);
    },
    findById(id: string) {
        return UserModel.findById(id).lean();
    },
};