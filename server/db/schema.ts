// import "server-only"; // Temporarily disabled for test compatibility

import { createConnectSchema } from "./connect-schema";
import { createAuditSchema } from "./audit-schema";
import { createIdentitySchema } from "./identity-schema";
import { createPasskeySchema } from "./passkey-schema";
import { createOperationsSchema } from "./operations-schema";

export const {
  roleEnum,
  approvalStatusEnum,
  accountStatusEnum,
  accounts,
  sessions,
  rateLimits,
  registrationLink,
} = createIdentitySchema();

export const {
  gateStatusEnum,
  activityStatusEnum,
  permissionStateEnum,
  persitLinkStatusEnum,
  gates,
  activities,
  gpsLocations,
  persitLinks,
} = createOperationsSchema(accounts);

export const { newsAudienceEnum, news, newsMedia, newsReads } = createConnectSchema(accounts);

export const { auditLogs } = createAuditSchema();

export type Account = typeof accounts.$inferSelect;
export type NewAccount = typeof accounts.$inferInsert;
export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;
export type RateLimit = typeof rateLimits.$inferSelect;
export type NewRateLimit = typeof rateLimits.$inferInsert;
export type RegistrationLink = typeof registrationLink.$inferSelect;
export type Gate = typeof gates.$inferSelect;
export type NewGate = typeof gates.$inferInsert;
export type Activity = typeof activities.$inferSelect;
export type NewActivity = typeof activities.$inferInsert;
export type GpsLocation = typeof gpsLocations.$inferSelect;
export type NewGpsLocation = typeof gpsLocations.$inferInsert;
export type PersitLink = typeof persitLinks.$inferSelect;
export type NewPersitLink = typeof persitLinks.$inferInsert;
export type AuditLog = typeof auditLogs.$inferSelect;
export type News = typeof news.$inferSelect;
export type NewNews = typeof news.$inferInsert;
export type NewsRead = typeof newsReads.$inferSelect;
export type NewNewsRead = typeof newsReads.$inferInsert;

export const { passkeys, authChallenges, passkeyRecoveryTokens } =
  createPasskeySchema(accounts);
