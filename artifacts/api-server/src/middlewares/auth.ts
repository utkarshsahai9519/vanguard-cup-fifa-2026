import { getAuth } from "@clerk/express";
import { type Request, type Response, type NextFunction } from "express";

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const auth = getAuth(req);
  if (!auth?.userId) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  (req as any).clerkUserId = auth.userId;
  next();
}

export function requireStaff(req: Request, res: Response, next: NextFunction) {
  const auth = getAuth(req);
  if (!auth?.userId) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  const meta = auth.sessionClaims?.publicMetadata as Record<string, unknown> | undefined;
  const role = meta?.role as string | undefined;
  if (role !== "staff" && role !== "admin") {
    return res.status(403).json({ error: "Forbidden: staff access required" });
  }
  (req as any).clerkUserId = auth.userId;
  next();
}
