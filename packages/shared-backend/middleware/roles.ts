import type { FastifyReply, FastifyRequest } from 'fastify';

export type AppRole = 'admin' | 'editor' | 'dealer' | 'integrator';

/**
 * `integrator`: dis bir yoneticinin (ornegin Ihracat Radari web modulu) servis
 * hesabi. Icerik ve site ayarlarini yonetir; kullanici, veritabani ve uygulama
 * anahtari yonetimine ERISEMEZ.
 *
 * NOT: rol yalniz `user_roles.role` enum'u `integrator` iceren kurulumlarda
 * atanabilir (001_auth_schema.sql). Mevcut kurulumlarda enum degeri yoktur;
 * ALTER yasak oldugu icin taze kurulumla gelir. O zamana kadar servis hesabi
 * `admin` rolundedir ve sinir karsi taraftaki izin listesiyle korunur.
 */
export const INTEGRATOR_ROLE: AppRole = 'integrator';

type RequestUserRoleLike = {
  role?: unknown;
  roles?: unknown;
  is_admin?: unknown;
};

function readRequestUser(req: FastifyRequest): RequestUserRoleLike {
  const user = (req as FastifyRequest & { user?: unknown }).user;
  if (typeof user !== 'object' || user === null || Array.isArray(user)) {
    return {};
  }
  return user as RequestUserRoleLike;
}

function getRoleBag(req: FastifyRequest): { role?: string; roles: string[]; isAdmin: boolean } {
  const user = readRequestUser(req);
  return {
    role: typeof user.role === 'string' ? user.role : undefined,
    roles: Array.isArray(user.roles) ? user.roles.filter((role): role is string => typeof role === 'string') : [],
    isAdmin: user.is_admin === true,
  };
}

export function hasAnyRole(req: FastifyRequest, allowed: AppRole[]): boolean {
  const bag = getRoleBag(req);
  if (bag.isAdmin && allowed.includes('admin')) return true;
  if (bag.role && allowed.includes(bag.role as AppRole)) return true;
  return bag.roles.some((r: string) => allowed.includes(r as AppRole));
}

function forbiddenError(): Error {
  const err = new Error('forbidden');
  (err as Error & { statusCode: number }).statusCode = 403;
  return err;
}

export async function requireRoles(
  req: FastifyRequest,
  _reply: FastifyReply,
  allowed: AppRole[],
) {
  if (hasAnyRole(req, allowed)) return;
  throw forbiddenError();
}

export async function requireAdmin(req: FastifyRequest, reply: FastifyReply) {
  return requireRoles(req, reply, ['admin']);
}

export async function requireEditor(req: FastifyRequest, reply: FastifyReply) {
  return requireRoles(req, reply, ['admin', 'editor']);
}

export async function requireDealer(req: FastifyRequest, reply: FastifyReply) {
  return requireRoles(req, reply, ['admin', 'dealer']);
}

/**
 * Icerik ve site ayari yonetimi: admin, editor ya da integrator.
 * Kullanici/DB/uygulama yonetimi bu kapiyi KULLANMAZ; onlar requireAdmin'dedir.
 */
export async function requireContentManager(
  req: FastifyRequest,
  reply: FastifyReply,
) {
  return requireRoles(req, reply, ['admin', 'editor', 'integrator']);
}

/** Site ayarlari/tema gibi kurulum genelinde yonetim: admin ya da integrator. */
export async function requireSiteManager(
  req: FastifyRequest,
  reply: FastifyReply,
) {
  return requireRoles(req, reply, ['admin', 'integrator']);
}
