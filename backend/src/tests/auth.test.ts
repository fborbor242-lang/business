import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import request from 'supertest';
import app from '../app';

// Mock prisma for unit tests
vi.mock('../lib/prisma', () => ({
  prisma: {
    user: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
    },
    auditLog: { create: vi.fn() },
    companySettings: { count: vi.fn().mockResolvedValue(1) },
    expenseCategory: { upsert: vi.fn() },
    $connect: vi.fn(),
    $disconnect: vi.fn(),
  },
}));

import { prisma } from '../lib/prisma';
import bcrypt from 'bcryptjs';

const mockPrisma = prisma as typeof prisma & {
  user: { findFirst: ReturnType<typeof vi.fn>; count: ReturnType<typeof vi.fn>; create: ReturnType<typeof vi.fn> };
};

describe('Auth API', () => {
  beforeAll(async () => {
    // Set test env vars
    process.env.JWT_SECRET = 'test-secret-long-enough-for-signing-tokens-123456';
    process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-long-enough-123456';
    process.env.JWT_EXPIRES_IN = '8h';
  });

  describe('POST /api/auth/login', () => {
    it('returns 400 when username is missing', async () => {
      const res = await request(app).post('/api/auth/login').send({ password: 'test' });
      expect(res.status).toBe(400);
    });

    it('returns 400 when password is missing', async () => {
      const res = await request(app).post('/api/auth/login').send({ username: 'admin' });
      expect(res.status).toBe(400);
    });

    it('returns 401 when user does not exist', async () => {
      mockPrisma.user.findFirst = vi.fn().mockResolvedValue(null);
      const res = await request(app).post('/api/auth/login').send({ username: 'admin', password: 'wrong' });
      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Invalid credentials');
    });

    it('returns 401 when password is wrong', async () => {
      const hash = await bcrypt.hash('correct', 10);
      mockPrisma.user.findFirst = vi.fn().mockResolvedValue({
        id: 'user-1',
        username: 'admin',
        email: 'admin@test.com',
        passwordHash: hash,
        role: 'ADMIN',
        firstName: 'Admin',
        lastName: 'User',
        isActive: true,
      });
      (prisma.user.update as ReturnType<typeof vi.fn>).mockResolvedValue({});
      (prisma.auditLog.create as ReturnType<typeof vi.fn>).mockResolvedValue({});

      const res = await request(app).post('/api/auth/login').send({ username: 'admin', password: 'wrong' });
      expect(res.status).toBe(401);
    });

    it('returns 200 with tokens on valid credentials', async () => {
      const hash = await bcrypt.hash('Admin@1234', 10);
      mockPrisma.user.findFirst = vi.fn().mockResolvedValue({
        id: 'user-1',
        username: 'admin',
        email: 'admin@test.com',
        passwordHash: hash,
        role: 'ADMIN',
        firstName: 'Admin',
        lastName: 'User',
        isActive: true,
      });
      (prisma.user.update as ReturnType<typeof vi.fn>).mockResolvedValue({});
      (prisma.auditLog.create as ReturnType<typeof vi.fn>).mockResolvedValue({});

      const res = await request(app).post('/api/auth/login').send({ username: 'admin', password: 'Admin@1234' });
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('refreshToken');
      expect(res.body.user.role).toBe('ADMIN');
    });
  });

  describe('GET /health', () => {
    it('returns 200 with status ok', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns 401 without token', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });
  });
});
