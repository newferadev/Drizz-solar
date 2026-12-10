declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: "ADMIN" | "STAFF" | "CUSTOMER";
        email: string;
      };
      rawBody?: Buffer;
    }
  }
}

export {};
