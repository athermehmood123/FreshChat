import { connectDatabase } from '../config/database';
import { User, UserRole } from '../models/user.model';
import { hashPassword } from '../utils/password';
import { config } from '../config';
import { logger } from '../utils/logger';

async function seedAdmin(): Promise<void> {
  await connectDatabase();

  const existing = await User.findOne({ role: UserRole.SUPER_ADMIN });

  if (existing) {
    logger.info(`Super admin already exists: ${existing.username}`);
    process.exit(0);
  }

  const hashedPassword = await hashPassword(config.seed.adminPassword);

  const admin = await User.create({
    username: config.seed.adminUsername,
    password: hashedPassword,
    role: UserRole.SUPER_ADMIN,
    workspaceIds: [],
    isActive: true,
  });

  logger.info(`Super admin created: ${admin.username}`);
  process.exit(0);
}

seedAdmin().catch((error) => {
  logger.error('Seed failed:', error);
  process.exit(1);
});
